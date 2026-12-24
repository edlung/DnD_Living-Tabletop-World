import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { readSeat, type Seat } from './recipients.ts';
import {
  cardsOf,
  Hub,
  readConditions,
  readKept,
  readMove,
  readPause,
  readPost,
  readScreen,
  readStatus,
  readTable,
  readTell,
  ROOM,
  tvOf,
  type RelayEvent,
} from './hub.ts';
import { MAX_TABLE_BODY, readSealed, TABLE_ID, type TableStore } from './tables.ts';

/**
 * The relay's HTTP side (ADR 0077), behind the site's proxy at the same origin:
 *
 * - `GET /relay/v1/rooms/<room>/events`: the DM's book listens (Server-Sent Events, a ping every
 *   `pingMs` so proxies keep the stream open);
 * - `POST /relay/v1/rooms/<room>/rolls`: a player's card posts one roll (JSON, at most `MAX_BODY`
 *   bytes, only from an allowed origin) and learns how many books heard it;
 * - `POST /relay/v1/rooms/<room>/status`: a card posts its hero's hit points and death saving
 *   throws (ADR 0078), the same way and under the same limits;
 * - `POST /relay/v1/rooms/<room>/move`: a card leads its hero's figure to a square; the book decides;
 * - `POST /relay/v1/rooms/<room>/pause`: a card asks the table for a pause, without a name (ADR 0080);
 * - `GET /relay/v1/rooms/<room>/cards`: the players' cards listen (SSE) for what the book sends them;
 * - `POST /relay/v1/rooms/<room>/conditions`: the book posts the heroes' conditions from its fight
 *   to the cards (ADR 0084); the answer counts the cards that heard it;
 * - `POST /relay/v1/rooms/<room>/kept`: a card posts its hero's kept state to the book, which keeps
 *   a copy (ADR 0088; at most `MAX_KEPT_BODY` bytes);
 * - `POST /relay/v1/rooms/<room>/restore`: the book posts its copy of a hero back to the cards;
 * - `POST /relay/v1/rooms/<room>/table`: the book posts the table's level and the heroes' names to
 *   the cards (ADR 0091);
 * - `GET /relay/v1/rooms/<room>/tv`: a TV on another device listens (SSE) for what the book shows;
 * - `POST /relay/v1/rooms/<room>/screen`: the book posts the screen's state or a roll for the table
 *   to those screens (ADR 0092; at most `MAX_KEPT_BODY` bytes);
 * - `GET /relay/healthz`;
 * - `PUT /relay/v1/tables/<id>`, `GET /relay/v1/tables/<id>`: a table kept by a code (offline
 *   Stage 1710, ADR 0109), only when the relay is given a folder for them (`tables`).
 *
 * No roll is logged; the only thing written to disk is a table's ciphertext.
 */
export const MAX_BODY = 4096;
/** A hero's kept state carries what the player wrote down (found things with notes). */
export const MAX_KEPT_BODY = 16 * 1024;

export interface RelayOptions {
  readonly hub?: Hub;
  /** Origins a browser may post from (`https://ltw.vardahei.tech`). */
  readonly origins: readonly string[];
  readonly pingMs?: number;
  /** Where tables kept by a code live; without it their routes answer 503. */
  readonly tables?: TableStore;
}

const TABLE_PATH = /^\/relay\/v1\/tables\/([^/]+)$/;

const PATH =
  /^\/relay\/v1\/rooms\/([^/]+)\/(events|rolls|status|pause|cards|conditions|kept|restore|table|tv|screen|tell|move)$/;

function answer(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(text);
}

/** The client's address: the proxy in front appends it last to `X-Forwarded-For`. */
function addressOf(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  const list = (Array.isArray(forwarded) ? forwarded.join(',') : (forwarded ?? '')).split(',');
  const last = list[list.length - 1]?.trim();
  return last || req.socket.remoteAddress || 'unknown';
}

function readBody(req: IncomingMessage, most: number): Promise<string | null> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let done = false;
    req.on('data', (chunk: Buffer) => {
      if (done) return;
      size += chunk.length;
      if (size > most) {
        done = true;
        resolve(null);
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!done) resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', () => {
      if (!done) resolve(null);
    });
  });
}

export function createRelay(options: RelayOptions): Server {
  const hub = options.hub ?? new Hub();
  const pingMs = options.pingMs ?? 20_000;

  const listen = (
    req: IncomingMessage,
    res: ServerResponse,
    room: string,
    seat: Seat | null = null,
  ) => {
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no',
      'x-content-type-options': 'nosniff',
    });
    const joined = hub.join(room, {
      seat,
      send: (event, data) => {
        res.write(`event: ${event}\ndata: ${data}\n\n`);
      },
    });
    if (!joined.ok) {
      // Full: the browser tries again in a minute.
      res.end('retry: 60000\nevent: busy\ndata: {}\n\n');
      return;
    }
    res.write('retry: 3000\nevent: ready\ndata: {}\n\n');
    const ping = setInterval(() => {
      res.write(': ping\n\n');
    }, pingMs);
    const stop = () => {
      clearInterval(ping);
      joined.leave();
    };
    req.on('close', stop);
    res.on('error', stop);
  };

  const post = async (
    req: IncomingMessage,
    res: ServerResponse,
    room: string,
    kind: RelayEvent,
  ) => {
    const origin = req.headers.origin;
    if (!origin || !options.origins.includes(origin)) {
      answer(res, 403, { error: 'origin' });
      return;
    }
    const copy = kind === 'kept' || kind === 'restore';
    const large = copy || kind === 'screen';
    const text = await readBody(req, large ? MAX_KEPT_BODY : MAX_BODY);
    if (text === null) {
      answer(res, 413, { error: 'size' });
      return;
    }
    const data =
      kind === 'roll'
        ? readPost(text)
        : kind === 'status'
          ? readStatus(text)
          : kind === 'move'
            ? readMove(text)
            : kind === 'pause'
              ? readPause(text)
              : copy
                ? readKept(text, kind === 'restore')
                : kind === 'table'
                  ? readTable(text)
                  : kind === 'screen'
                    ? readScreen(text)
                    : kind === 'tell'
                      ? readTell(text)
                      : readConditions(text);
    if (!data) {
      answer(res, 400, { error: 'shape' });
      return;
    }
    // What the book sends (the heroes' conditions, its copy of a hero) goes to the cards' side of
    // the room, everything else to the book's.
    const toCards =
      kind === 'conditions' || kind === 'restore' || kind === 'table' || kind === 'tell';
    const side = kind === 'screen' ? tvOf(room) : toCards ? cardsOf(room) : room;
    const sent = hub.post(side, addressOf(req), data, kind);
    if (!sent.ok) {
      answer(res, 429, { error: 'busy' });
      return;
    }
    answer(res, 200, { heard: sent.heard, ...(sent.ambiguous ? { ambiguous: true } : {}) });
  };

  /** A table kept by a code: its ciphertext put and taken back. */
  const table = async (req: IncomingMessage, res: ServerResponse, id: string) => {
    const store = options.tables;
    if (!store) {
      answer(res, 503, { error: 'off' });
      return;
    }
    if (!TABLE_ID.test(id)) {
      answer(res, 404, { error: 'not found' });
      return;
    }
    if (req.method === 'GET') {
      const sealed = await store.get(id);
      if (sealed === null) answer(res, 404, { error: 'not found' });
      else answer(res, 200, JSON.parse(sealed));
      return;
    }
    if (req.method !== 'PUT') {
      answer(res, 405, { error: 'method' });
      return;
    }
    const origin = req.headers.origin;
    if (!origin || !options.origins.includes(origin)) {
      answer(res, 403, { error: 'origin' });
      return;
    }
    const text = await readBody(req, MAX_TABLE_BODY);
    if (text === null) {
      answer(res, 413, { error: 'size' });
      return;
    }
    const sealed = readSealed(text);
    if (!sealed) {
      answer(res, 400, { error: 'shape' });
      return;
    }
    const kept = await store.put(id, sealed, addressOf(req));
    if (kept === 'busy') answer(res, 429, { error: 'busy' });
    else if (kept === 'full') answer(res, 507, { error: 'full' });
    else answer(res, 200, { kept: true });
  };

  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://relay');
    if (url.pathname === '/relay/healthz') {
      answer(res, 200, { ok: true, listeners: hub.listeners });
      return;
    }
    const kept = TABLE_PATH.exec(url.pathname);
    if (kept) {
      void table(req, res, kept[1] ?? '').catch(() => {
        answer(res, 500, { error: 'store' });
      });
      return;
    }
    const match = PATH.exec(url.pathname);
    const room = match?.[1] ?? '';
    if (!match || !ROOM.test(room)) {
      answer(res, 404, { error: 'not found' });
      return;
    }
    if (match[2] === 'events' && req.method === 'GET') {
      listen(req, res, room);
    } else if (match[2] === 'rolls' && req.method === 'POST') {
      void post(req, res, room, 'roll');
    } else if (match[2] === 'status' && req.method === 'POST') {
      void post(req, res, room, 'status');
    } else if (match[2] === 'move' && req.method === 'POST') {
      void post(req, res, room, 'move');
    } else if (match[2] === 'pause' && req.method === 'POST') {
      void post(req, res, room, 'pause');
    } else if (match[2] === 'cards' && req.method === 'GET') {
      const seat = readSeat(url.searchParams);
      if (seat === undefined) {
        answer(res, 400, { error: 'seat' });
        return;
      }
      listen(req, res, cardsOf(room), seat);
    } else if (match[2] === 'tv' && req.method === 'GET') {
      listen(req, res, tvOf(room));
    } else if (match[2] === 'screen' && req.method === 'POST') {
      void post(req, res, room, 'screen');
    } else if (match[2] === 'conditions' && req.method === 'POST') {
      void post(req, res, room, 'conditions');
    } else if (
      (match[2] === 'kept' ||
        match[2] === 'restore' ||
        match[2] === 'table' ||
        match[2] === 'tell') &&
      req.method === 'POST'
    ) {
      void post(req, res, room, match[2]);
    } else {
      answer(res, 405, { error: 'method' });
    }
  });
}
