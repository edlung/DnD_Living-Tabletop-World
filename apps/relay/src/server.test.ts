import { request, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createRelay } from './server.ts';

/**
 * The relay over a real loopback socket (`node:http`, not the trapped `fetch`): a book listens, a
 * card posts, the book hears the roll.
 */
const ORIGIN = 'https://table.example';
const room = 'AAAAAAAAAAAAAAAAAAAAAA';
let server: ReturnType<typeof createRelay>;
let port = 0;

beforeEach(async () => {
  server = createRelay({ origins: [ORIGIN], pingMs: 50 });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  port = (server.address() as AddressInfo).port;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) =>
    server.close(() => {
      resolve();
    }),
  );
});

function call(
  method: string,
  path: string,
  body?: string,
  headers: Record<string, string> = {},
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => {
        text += chunk;
      });
      res.on('end', () => {
        resolve({ status: res.statusCode ?? 0, text });
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}

function listen(
  path = `/relay/v1/rooms/${room}/events`,
): Promise<{ res: IncomingMessage; next: (event: string) => Promise<string> }> {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path });
    req.on('response', (res) => {
      res.setEncoding('utf8');
      let buffer = '';
      const waiting: { event: string; resolve: (data: string) => void }[] = [];
      res.on('data', (chunk: string) => {
        buffer += chunk;
        let at = buffer.indexOf('\n\n');
        while (at >= 0) {
          const block = buffer.slice(0, at);
          buffer = buffer.slice(at + 2);
          const event = /^event: (.+)$/m.exec(block)?.[1];
          const data = /^data: (.+)$/m.exec(block)?.[1] ?? '';
          const index = waiting.findIndex((w) => w.event === event);
          if (index >= 0) waiting.splice(index, 1)[0]?.resolve(data);
          at = buffer.indexOf('\n\n');
        }
      });
      resolve({
        res,
        next: (event) => new Promise((done) => waiting.push({ event, resolve: done })),
      });
    });
    req.on('error', reject);
    req.end();
  });
}

const roll = JSON.stringify({ v: 1, campaign: 'c', who: 'Финн', title: 'к20', result: { t: 1 } });

describe('the relay over HTTP', () => {
  it('passes a card’s roll to the listening book and says one heard it', async () => {
    const book = await listen();
    expect(book.res.headers['content-type']).toContain('text/event-stream');
    const heard = book.next('roll');
    const posted = await call('POST', `/relay/v1/rooms/${room}/rolls`, roll, { origin: ORIGIN });
    expect(posted).toEqual({ status: 200, text: '{"heard":1}' });
    expect(JSON.parse(await heard)).toMatchObject({ who: 'Финн', result: { t: 1 } });
    book.res.destroy();
  });

  it('says nobody heard when no book listens', async () => {
    const posted = await call('POST', `/relay/v1/rooms/${room}/rolls`, roll, { origin: ORIGIN });
    expect(posted.text).toBe('{"heard":0}');
  });

  it('refuses another origin, a missing origin, a large body and a wrong shape', async () => {
    const path = `/relay/v1/rooms/${room}/rolls`;
    expect((await call('POST', path, roll, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await call('POST', path, roll)).status).toBe(403);
    expect((await call('POST', path, 'x'.repeat(5000), { origin: ORIGIN })).status).toBe(413);
    expect((await call('POST', path, '{"v":1}', { origin: ORIGIN })).status).toBe(400);
  });

  it('answers 404 for a bad room or path and 405 for a wrong method', async () => {
    expect((await call('GET', '/relay/v1/rooms/short/events')).status).toBe(404);
    expect((await call('GET', '/elsewhere')).status).toBe(404);
    expect((await call('GET', `/relay/v1/rooms/${room}/rolls`)).status).toBe(405);
    expect((await call('GET', '/relay/healthz')).status).toBe(200);
  });

  it('passes a hero’s status as its own event and refuses a wrong one', async () => {
    const book = await listen();
    const heard = book.next('status');
    const status = JSON.stringify({
      v: 1,
      campaign: 'c',
      hero: 'finn',
      hp: 0,
      max: 20,
      saves: { ok: 1, fail: 2 },
      extra: 'dropped',
    });
    const path = `/relay/v1/rooms/${room}/status`;
    expect((await call('POST', path, status, { origin: ORIGIN })).text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual({
      v: 1,
      campaign: 'c',
      hero: 'finn',
      hp: 0,
      max: 20,
      saves: { ok: 1, fail: 2 },
    });
    const wrong = status.replace('"fail":2', '"fail":9');
    expect((await call('POST', path, wrong, { origin: ORIGIN })).status).toBe(400);
    expect((await call('POST', path, roll, { origin: ORIGIN })).status).toBe(400);
    book.res.destroy();
  });

  it('passes a call for a pause with the book only, never who asked (ADR 0080)', async () => {
    const book = await listen();
    const heard = book.next('pause');
    const path = `/relay/v1/rooms/${room}/pause`;
    const call1 = JSON.stringify({ v: 1, campaign: 'c', hero: 'finn' });
    expect((await call('POST', path, call1, { origin: ORIGIN })).text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual({ v: 1, campaign: 'c' });
    expect((await call('POST', path, '{"v":2,"campaign":"c"}', { origin: ORIGIN })).status).toBe(
      400,
    );
    expect((await call('POST', path, call1)).status).toBe(403);
    book.res.destroy();
  });

  it('passes a figure a player leads with the book only, written anew', async () => {
    const book = await listen();
    const card = await listen(`/relay/v1/rooms/${room}/cards`);
    const heard = book.next('move');
    const path = `/relay/v1/rooms/${room}/move`;
    const move = { v: 1, campaign: 'c', hero: 'finn', fight: 'dock-keepers', x: 4, y: 7 };
    const sent = JSON.stringify({ ...move, hp: 3 });
    expect((await call('POST', path, sent, { origin: ORIGIN })).text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual(move);
    for (const wrong of [{ x: -1 }, { y: 2.5 }, { x: 60 }, { hero: '' }, { fight: 7 }, { v: 2 }])
      expect(
        (await call('POST', path, JSON.stringify({ ...move, ...wrong }), { origin: ORIGIN }))
          .status,
      ).toBe(400);
    expect((await call('POST', path, sent)).status).toBe(403);
    book.res.destroy();
    card.res.destroy();
  });

  it('passes the heroes’ conditions only to the cards’ side of the room (ADR 0084)', async () => {
    const book = await listen();
    const card = await listen(`/relay/v1/rooms/${room}/cards`);
    const heard = card.next('conditions');
    const message = JSON.stringify({
      v: 1,
      campaign: 'c',
      heroes: [
        { hero: 'finn', conditions: [{ id: 'poisoned', rounds: 2 }], concentrating: false, x: 1 },
      ],
    });
    const path = `/relay/v1/rooms/${room}/conditions`;
    expect((await call('POST', path, message, { origin: ORIGIN })).text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual({
      v: 1,
      campaign: 'c',
      heroes: [{ hero: 'finn', conditions: [{ id: 'poisoned', rounds: 2 }], concentrating: false }],
    });
    const wrong = message.replace('"poisoned"', '"<b>"');
    expect((await call('POST', path, wrong, { origin: ORIGIN })).status).toBe(400);
    // A roll still reaches the book alone: a card listening does not count as a book.
    const posted = await call('POST', `/relay/v1/rooms/${room}/rolls`, roll, { origin: ORIGIN });
    expect(posted.text).toBe('{"heard":1}');
    book.res.destroy();
    card.res.destroy();
  });

  it('passes a hero’s kept state to the book and the book’s copy back to the cards (ADR 0088)', async () => {
    const book = await listen();
    const card = await listen(`/relay/v1/rooms/${room}/cards?campaign=c&hero=finn`);
    const kept = `/relay/v1/rooms/${room}/kept`;
    const restore = `/relay/v1/rooms/${room}/restore`;
    // More than a roll's body: what a player wrote down rides along.
    const note = 'я'.repeat(2500);
    const state = { hp: 7, slots: [], found: [{ id: 'a1', name: 'Ключ', note }] };
    const message = { v: 1, campaign: 'c', hero: 'finn', level: 3, at: 1700, state, extra: 'no' };
    const atBook = book.next('kept');
    const sent = await call('POST', kept, JSON.stringify(message), { origin: ORIGIN });
    expect(sent.text).toBe('{"heard":1}');
    expect(JSON.parse(await atBook)).toEqual({
      v: 1,
      campaign: 'c',
      hero: 'finn',
      level: 3,
      at: 1700,
      state,
    });
    // A card with nothing asks: no state.
    const asked = book.next('kept');
    const ask = JSON.stringify({ v: 1, campaign: 'c', hero: 'finn', level: 3, at: 0, state: null });
    expect((await call('POST', kept, ask, { origin: ORIGIN })).status).toBe(200);
    expect(JSON.parse(await asked)).toMatchObject({ at: 0, state: null });
    // The book's copy goes to the cards' side only, and never without a state.
    const atCard = card.next('restore');
    const back = JSON.stringify({ v: 1, campaign: 'c', hero: 'finn', level: 4, at: 1700, state });
    expect((await call('POST', restore, back, { origin: ORIGIN })).text).toBe('{"heard":1}');
    expect(JSON.parse(await atCard)).toMatchObject({ hero: 'finn', level: 4, state: { hp: 7 } });
    expect((await call('POST', restore, ask, { origin: ORIGIN })).status).toBe(400);
    for (const wrong of [
      { ...message, level: 21 },
      { ...message, at: -1 },
      { ...message, state: [1] },
      { ...message, hero: '' },
    ])
      expect((await call('POST', kept, JSON.stringify(wrong), { origin: ORIGIN })).status).toBe(
        400,
      );
    const large = JSON.stringify({ ...message, state: { note: 'x'.repeat(17_000) } });
    expect((await call('POST', kept, large, { origin: ORIGIN })).status).toBe(413);
    book.res.destroy();
    card.res.destroy();
  });

  it('passes the book’s word to the cards only, by its envelope (ADR 0095)', async () => {
    const book = await listen();
    const card = await listen(`/relay/v1/rooms/${room}/cards?campaign=c&hero=tess`);
    const path = `/relay/v1/rooms/${room}/tell`;
    const message = {
      v: 1,
      campaign: 'c',
      kind: 'turn',
      body: { round: 2, at: 'finn', name: 'Финн' },
      secret: 'no',
    };
    const heard = card.next('tell');
    const sent = await call('POST', path, JSON.stringify(message), { origin: ORIGIN });
    expect(sent.text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual({
      v: 1,
      campaign: 'c',
      kind: 'turn',
      to: null,
      body: { round: 2, at: 'finn', name: 'Финн' },
    });
    const one = card.next('tell');
    await call('POST', path, JSON.stringify({ ...message, to: 'tess' }), { origin: ORIGIN });
    expect(JSON.parse(await one)).toMatchObject({ to: 'tess' });
    for (const wrong of [
      { ...message, kind: 'Turn' },
      { ...message, kind: 'x' },
      { ...message, kind: 'a-very-long-kind-of-word' },
      { ...message, to: '' },
      { ...message, to: 7 },
      { ...message, body: [1] },
      { ...message, body: 'text' },
      { ...message, campaign: '' },
      { ...message, v: 2 },
    ])
      expect((await call('POST', path, JSON.stringify(wrong), { origin: ORIGIN })).status).toBe(
        400,
      );
    // The ordinary body's limit holds, and the book's own side hears nothing of it.
    const big = { ...message, body: { text: 'я'.repeat(3000) } };
    expect((await call('POST', path, JSON.stringify(big), { origin: ORIGIN })).status).toBe(413);
    let onBook = false;
    void book.next('tell').then(() => {
      onBook = true;
    });
    const last = card.next('tell');
    await call('POST', path, JSON.stringify(message), { origin: ORIGIN });
    await last;
    expect(onBook).toBe(false);
    book.res.destroy();
    card.res.destroy();
  });

  it('passes the table’s level and the heroes’ names to the cards only (ADR 0091)', async () => {
    const book = await listen();
    const card = await listen(`/relay/v1/rooms/${room}/cards`);
    const path = `/relay/v1/rooms/${room}/table`;
    const message = {
      v: 1,
      campaign: 'c',
      level: 4,
      heroes: [{ hero: 'finn', name: 'Борода', extra: 1 }],
      secret: 'no',
    };
    const heard = card.next('table');
    const sent = await call('POST', path, JSON.stringify(message), { origin: ORIGIN });
    expect(sent.text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual({
      v: 1,
      campaign: 'c',
      level: 4,
      heroes: [{ hero: 'finn', name: 'Борода' }],
    });
    for (const wrong of [
      { ...message, level: 0 },
      { ...message, level: 21 },
      { ...message, heroes: [{ hero: 'finn', name: 'x'.repeat(61) }] },
      { ...message, heroes: 'all' },
    ])
      expect((await call('POST', path, JSON.stringify(wrong), { origin: ORIGIN })).status).toBe(
        400,
      );
    book.res.destroy();
    card.res.destroy();
  });

  it('passes what the book shows to a TV on another device only (ADR 0092)', async () => {
    const book = await listen();
    const card = await listen(`/relay/v1/rooms/${room}/cards`);
    const tv = await listen(`/relay/v1/rooms/${room}/tv`);
    const path = `/relay/v1/rooms/${room}/screen`;
    const message = {
      v: 1,
      campaign: 'c',
      type: 'state',
      body: { campaign: 'c', view: { kind: 'cover' }, call: null, seq: 3 },
      extra: 'no',
    };
    const heard = tv.next('screen');
    const sent = await call('POST', path, JSON.stringify(message), { origin: ORIGIN });
    expect(sent.text).toBe('{"heard":1}');
    expect(JSON.parse(await heard)).toEqual({
      v: 1,
      campaign: 'c',
      type: 'state',
      body: message.body,
    });
    for (const wrong of [
      { ...message, type: 'secret' },
      { ...message, body: [1] },
      { ...message, campaign: '' },
    ])
      expect((await call('POST', path, JSON.stringify(wrong), { origin: ORIGIN })).status).toBe(
        400,
      );
    // A screen is not a book: a card's roll still counts one listener.
    const posted = await call('POST', `/relay/v1/rooms/${room}/rolls`, roll, { origin: ORIGIN });
    expect(posted.text).toBe('{"heard":1}');
    book.res.destroy();
    card.res.destroy();
    tv.res.destroy();
  });

  it('only counts the addressed open card and preserves the common stream', async () => {
    const base = `/relay/v1/rooms/${room}`;
    const post = (message: object) =>
      call('POST', base + '/tell', JSON.stringify(message), { origin: ORIGIN });
    const other = await listen(base + '/cards?campaign=c&hero=tess');
    const unbound = await listen(base + '/cards');
    const letter = {
      v: 1,
      campaign: 'c',
      kind: 'gift',
      to: 'finn',
      body: { id: 'aaa111', note: 'только Финну' },
    };
    const onOther = other.next('tell'),
      onOld = unbound.next('tell');
    expect((await post(letter)).text).toBe('{"heard":0}');
    const card = await listen(base + '/cards?campaign=c&hero=finn');
    const onCard = card.next('tell');
    expect((await post({ ...letter, v: 2 })).text).toBe('{"heard":1}');
    expect(JSON.parse(await onCard)).toEqual(letter);
    const all = { ...letter, to: null, body: { id: 'bbb222', note: 'для всех' } };
    expect((await post(all)).text).toBe('{"heard":3}');
    expect(JSON.parse(await onOther)).toEqual(all);
    expect(JSON.parse(await onOld)).toEqual(all);
    for (const x of [card, other, unbound]) x.res.destroy();
  });

  it('keeps a personal gift off both copies of a hero and rejects ambiguous subscriptions', async () => {
    const base = `/relay/v1/rooms/${room}`;
    const path = base + '/cards?campaign=c&hero=finn';
    const a = await listen(path),
      b = await listen(path);
    const letter = {
      v: 2,
      campaign: 'c',
      kind: 'gift',
      to: 'finn',
      body: { id: 'aaa111', note: 'только Финну' },
    };
    const answer = await call('POST', base + '/tell', JSON.stringify(letter), { origin: ORIGIN });
    expect(JSON.parse(answer.text)).toEqual({ heard: 0, ambiguous: true });
    expect((await call('GET', path + '&hero=tess')).status).toBe(400);
    a.res.destroy();
    b.res.destroy();
  });
});
