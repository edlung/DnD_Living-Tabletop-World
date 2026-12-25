import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { TABLE_ID, tiesOf, type Books } from './book.ts';
import type { Code, Codes } from './codes.ts';
import { sourceOf, type Maker } from './maker.ts';
import { Turns } from './files.ts';
import { HERO_ID, KEY, sameHash } from './secrets.ts';
import { MOST_OPEN, PICTURE, type HeroStore } from './store.ts';
import type { HeroRecord } from './types.ts';
import { masterView, openView, playerView, readWho, readWord, readWords } from './views.ts';

/**
 * The studio's HTTP side (ADR 0126), behind the site's proxy at the same origin:
 *
 * - `POST /studio/v1/enter` `{code}`: the owner's code for a token of this device;
 * - `GET /studio/v1/table`: how many heroes the code has left (`authorization: Bearer <token>`);
 * - `POST /studio/v1/heroes` `{table}`: an invitation, `{id, pen}`; `GET …?table=`: the table's heroes;
 * - `GET /studio/v1/heroes/<id>`: the player's view with the pen (`x-studio-pen`), the master's with
 *   the token, and with neither what everybody may see of a hero who sits at a table;
 * - `PUT /studio/v1/heroes/<id>`: who the hero is, the portrait chosen, the story mended;
 * - `POST /studio/v1/heroes/<id>/portrait|story|offer`: by the pen or the token;
 *   `…/take|back|figure|paths|seat`: by the token; `DELETE`: by the token;
 * - `GET /studio/v1/pictures/<id>/<name>.webp`; `GET /studio/healthz`.
 */
export const MAX_BODY = 16 * 1024;

export interface StudioOptions {
  readonly origins: readonly string[];
  readonly store: HeroStore;
  readonly codes: Codes;
  readonly books: Books;
  readonly maker: Maker;
  /** Whether the month has money left for one more thing. */
  readonly funded: () => Promise<boolean>;
  readonly limits?: { readonly enterPerHour?: number; readonly perMinute?: number };
  readonly now?: () => number;
}

class Refused extends Error {
  readonly status: number;
  constructor(status: number, why: string) {
    super(why);
    this.status = status;
  }
}
const HERO = /^\/studio\/v1\/heroes\/([^/]+)(?:\/([a-z]+))?$/;
const PICTURES = /^\/studio\/v1\/pictures\/([^/]+)\/([^/]+)$/;
/** The sheet's address on the player's phone, as the table's own codes carry it. */
const SEAT = /^hero-[\w.%~-]{10,2600}$/;

function answer(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

/** The client's address: the proxy in front appends it last to `X-Forwarded-For`. */
function addressOf(req: IncomingMessage): string {
  const list = String(req.headers['x-forwarded-for'] ?? '').split(',');
  return list.at(-1)?.trim() || (req.socket.remoteAddress ?? 'unknown');
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Refused(413, 'size');
    chunks.push(chunk);
  }
  if (!size) return {};
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Refused(400, 'shape');
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Refused(400, 'shape');
  return value as Record<string, unknown>;
}

const said = (body: Readonly<Record<string, unknown>>, name: string): string => {
  const value = body[name];
  return typeof value === 'string' ? value : '';
};

/** So many in a while from one address. */
class Often {
  readonly #most: number;
  readonly #ms: number;
  readonly #seen = new Map<string, { at: number; n: number }>();
  constructor(most: number, ms: number) {
    this.#most = most;
    this.#ms = ms;
  }
  allows(key: string, now: number): boolean {
    if (this.#seen.size > 10_000)
      for (const [k, v] of this.#seen) if (now - v.at >= this.#ms) this.#seen.delete(k);
    const found = this.#seen.get(key);
    if (!found || now - found.at >= this.#ms) {
      this.#seen.set(key, { at: now, n: 1 });
      return true;
    }
    found.n += 1;
    return found.n <= this.#most;
  }
}

export function createStudio(options: StudioOptions): Server {
  const { origins, store, codes, books, maker, funded, limits = {} } = options;
  const now = options.now ?? Date.now;
  const entering = new Often(limits.enterPerHour ?? 12, 3_600_000);
  const asking = new Often(limits.perMinute ?? 300, 60_000);
  const inviting = new Turns();

  const codeOf = async (req: IncomingMessage): Promise<Code | null> => {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    return token ? codes.byToken(token) : null;
  };
  const master = async (req: IncomingMessage): Promise<Code> => {
    const code = await codeOf(req);
    if (!code) throw new Refused(401, 'token');
    return code;
  };
  const holdsPen = (req: IncomingMessage, hero: HeroRecord): boolean => {
    const pen = req.headers['x-studio-pen'];
    return typeof pen === 'string' && KEY.test(pen) && sameHash(pen, hero.pen);
  };
  const tiesFor = async (hero: HeroRecord) => {
    const book = await books.open(hero.book).catch(() => null);
    return book ? tiesOf(book) : [];
  };

  /** What a hero's owner may change: everything until it is handed over; then the master alone. */
  const mayWrite = (hero: HeroRecord, asMaster: boolean): boolean =>
    hero.stand === 'making' || (asMaster && hero.stand === 'offered');

  async function hero(req: IncomingMessage, res: ServerResponse, id: string, what?: string) {
    const found = HERO_ID.test(id) ? await store.get(id) : null;
    if (!found) throw new Refused(404, 'not found');
    const code = await codeOf(req);
    const asMaster = code?.id === found.code;
    const asPlayer = holdsPen(req, found);
    const say = async (next: HeroRecord | null) => {
      if (!next) throw new Refused(409, 'not now');
      const ties = await tiesFor(next);
      const now = maker.seen(next);
      answer(res, 200, asMaster ? masterView(now, ties) : playerView(now, ties));
    };
    if (req.method === 'GET' && !what) {
      if (asMaster || asPlayer) return say(found);
      // Nobody is told of a hero who does not sit at a table yet, not even that there is one.
      if (found.stand !== 'seated') throw new Refused(404, 'not found');
      answer(res, 200, openView(found));
      return;
    }
    if (!asMaster && !asPlayer) throw new Refused(404, 'not found');
    if (req.method === 'DELETE' && !what) {
      if (!asMaster) throw new Refused(403, 'master');
      await store.drop(id);
      answer(res, 200, { gone: true });
      return;
    }
    if (req.method === 'PUT' && !what) {
      const body = await readBody(req);
      return say(
        await store.change(id, (was) => {
          if (!mayWrite(was, asMaster)) return null;
          const who = body['who'] === undefined ? was.who : readWho(body['who']);
          const words = body['story'] === undefined ? null : readWords(body['story']);
          const chosen = body['chosen'] === undefined ? was.chosen : Number(body['chosen']);
          if (body['who'] !== undefined && !who) return null;
          if (chosen !== null && !was.portraits.includes(chosen)) return null;
          const story = words && was.story ? { ...was.story, ...words } : was.story;
          return { ...was, who, chosen, story };
        }),
      );
    }
    if (req.method !== 'POST' || !what) throw new Refused(405, 'method');
    const body = await readBody(req);
    switch (what) {
      case 'portrait':
      case 'story':
        if (!mayWrite(found, asMaster)) throw new Refused(409, 'not now');
        return say(await maker.begin(id, what));
      case 'offer':
        return say(
          await store.change(id, (was) =>
            was.stand === 'making' && whole(was) ? { ...was, stand: 'offered', word: '' } : null,
          ),
        );
      case 'take':
        if (!asMaster) throw new Refused(403, 'master');
        return say(await take(id));
      case 'back':
        if (!asMaster) throw new Refused(403, 'master');
        return say(
          await store.change(id, (was) =>
            // What was made of the hero stays aside: taken again unchanged, it is not paid for twice.
            was.stand === 'offered' || was.stand === 'taken'
              ? { ...was, stand: 'making', word: readWord(body['word']) }
              : null,
          ),
        );
      case 'figure':
      case 'paths':
        if (!asMaster) throw new Refused(403, 'master');
        return say(await maker.begin(id, what));
      case 'seat': {
        if (!asMaster) throw new Refused(403, 'master');
        const seat = said(body, 'seat');
        if (!SEAT.test(seat)) throw new Refused(400, 'shape');
        return say(
          await store.change(id, (was) =>
            // The paths are read before the evening: nobody sits down while they are being written.
            (was.stand === 'taken' && !maker.busy(id, 'paths')) || was.stand === 'seated'
              ? { ...was, stand: 'seated', seat }
              : null,
          ),
        );
      }
      default:
        throw new Refused(404, 'not found');
    }
  }

  /** Everything a hero needs is there, and nothing of it is just being made anew. */
  const whole = (was: HeroRecord): boolean =>
    Boolean(was.who?.name) &&
    was.chosen !== null &&
    was.story !== null &&
    !maker.busy(was.id, 'portrait') &&
    !maker.busy(was.id, 'story');

  /** The master takes the hero: the portrait is settled, the figure and the paths are begun. */
  async function take(id: string): Promise<HeroRecord | null> {
    const taken = await store.change(id, (was) =>
      (was.stand === 'offered' || was.stand === 'making') && whole(was)
        ? {
            ...{ ...was, stand: 'taken', word: '' },
            figure: was.figure && was.from.figure === sourceOf(was, 'figure'),
            woven: was.from.paths === sourceOf(was, 'paths') ? was.woven : null,
          }
        : null,
    );
    if (!taken) return null;
    for (const size of ['', '.t']) {
      const bytes = await store.picture(id, `p${String(taken.chosen)}${size}.webp`);
      if (bytes) await store.keepPicture(id, `face${size}.webp`, bytes);
    }
    if (!taken.figure) await maker.begin(id, 'figure');
    if (!taken.woven) await maker.begin(id, 'paths');
    return store.get(id);
  }

  async function heroes(req: IncomingMessage, res: ServerResponse, url: URL) {
    const code = await master(req);
    const mine = (await store.all()).filter((x) => x.code === code.id);
    if (req.method === 'GET') {
      const table = url.searchParams.get('table') ?? '';
      const shown = mine.filter((x) => x.table === table).sort((a, b) => a.made - b.made);
      answer(res, 200, {
        heroes: await Promise.all(
          shown.map(async (x) => masterView(maker.seen(x), await tiesFor(x))),
        ),
      });
      return;
    }
    if (req.method !== 'POST') throw new Refused(405, 'method');
    const table = said(await readBody(req), 'table');
    const id = TABLE_ID.exec(table)?.[1];
    if (!id || !(await books.open(id))) throw new Refused(422, 'book');
    const left = code.heroes - code.used.length;
    if (left <= 0) throw new Refused(402, 'code');
    // No more invitations than heroes: whoever comes last would have worked for nothing.
    const { hero: made, pen } = await inviting.take(code.id, async () => {
      const open = (await store.all()).filter(
        (x) => x.code === code.id && !code.used.includes(x.id) && x.stand !== 'seated',
      );
      if (open.length >= Math.min(MOST_OPEN, left)) throw new Refused(423, 'open');
      return store.add(code.id, id, table, now());
    });
    answer(res, 201, { id: made.id, pen });
  }

  async function picture(res: ServerResponse, id: string, name: string) {
    const bytes = HERO_ID.test(id) && PICTURE.test(name) ? await store.picture(id, name) : null;
    if (!bytes) throw new Refused(404, 'not found');
    res.writeHead(200, {
      'content-type': 'image/webp',
      'content-length': bytes.byteLength,
      // A try has a number of its own; the settled face changes only if the hero was handed back.
      'cache-control': name.startsWith('p') ? 'private, max-age=31536000, immutable' : 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    res.end(bytes);
  }

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://studio');
    const path = url.pathname;
    if (path === '/studio/healthz') {
      answer(res, 200, { ok: true });
      return;
    }
    if (!asking.allows(addressOf(req), now())) throw new Refused(429, 'busy');
    if (req.method !== 'GET' && !origins.includes(req.headers.origin ?? ''))
      throw new Refused(403, 'origin');
    const shown = PICTURES.exec(path);
    if (shown && req.method === 'GET') return picture(res, shown[1] ?? '', shown[2] ?? '');
    if (path === '/studio/v1/enter' && req.method === 'POST') {
      if (!entering.allows(addressOf(req), now())) throw new Refused(429, 'busy');
      const entered = await codes.enter(said(await readBody(req), 'code'), now());
      if (!entered) throw new Refused(404, 'code');
      const { token, code } = entered;
      answer(res, 200, { token, name: code.name, left: code.heroes - code.used.length });
      return;
    }
    if (path === '/studio/v1/table' && req.method === 'GET') {
      const code = await master(req);
      const left = Math.max(0, code.heroes - code.used.length);
      answer(res, 200, { name: code.name, left, funded: await funded() });
      return;
    }
    if (path === '/studio/v1/heroes') return heroes(req, res, url);
    const one = HERO.exec(path);
    if (one) return hero(req, res, one[1] ?? '', one[2]);
    throw new Refused(404, 'not found');
  }

  return createServer((req, res) => {
    handle(req, res).catch((error: unknown) => {
      if (res.headersSent) res.destroy();
      else if (error instanceof Refused) answer(res, error.status, { error: error.message });
      else answer(res, 500, { error: 'studio' });
      req.resume();
    });
  });
}
