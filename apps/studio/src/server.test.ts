import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { createStudio } from './server.ts';
import { PATHS, SECRET, STORY, studio, WHO } from './testing.ts';

/** The studio over HTTP, asked as a browser would ask it. The global `fetch` is a trap in unit tests. */
const { request } = await import('node:http');
const open: { close: () => void }[] = [];
afterEach(() => {
  for (const one of open.splice(0)) one.close();
});
const ORIGIN = 'https://table.test';

async function served(limits: { enterPerHour?: number } = {}) {
  const s = await studio();
  const server = createStudio({
    ...{
      origins: [ORIGIN],
      store: s.store,
      codes: s.codes,
      books: s.books,
      maker: s.maker,
      limits,
    },
    funded: () => Promise.resolve(true),
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  open.push(server);
  const { port } = server.address() as AddressInfo;
  const ask = (
    method: string,
    path: string,
    by: { token?: string; pen?: string; origin?: string } = {},
    body?: unknown,
  ) =>
    new Promise<{ status: number; body: Record<string, unknown>; text: string }>((done, fail) => {
      const text = body === undefined ? '' : JSON.stringify(body);
      const req = request(
        {
          ...{ host: '127.0.0.1', port, method, path: `/studio/v1/${path}` },
          headers: {
            origin: by.origin ?? ORIGIN,
            ...(by.token ? { authorization: `Bearer ${by.token}` } : {}),
            ...(by.pen ? { 'x-studio-pen': by.pen } : {}),
            'content-length': Buffer.byteLength(text),
          },
        },
        (res) => {
          const parts: Buffer[] = [];
          res.on('data', (part: Buffer) => parts.push(part));
          res.on('end', () => {
            const said = Buffer.concat(parts).toString('utf8');
            const json = String(res.headers['content-type']).includes('json');
            done({
              status: res.statusCode ?? 0,
              body: json ? (JSON.parse(said) as Record<string, unknown>) : {},
              text: said,
            });
          });
        },
      );
      req.on('error', fail);
      req.end(text);
    });
  const token = String((await ask('POST', 'enter', {}, { code: s.words })).body['token']);
  const invited = await ask('POST', 'heroes', { token }, { table: 'little-book.2' });
  const { id, pen } = invited.body as { id: string; pen: string };
  /** The hero as far as the master’s hands. */
  const offered = async () => {
    await ask('PUT', `heroes/${id}`, { pen }, { who: WHO });
    await ask('POST', `heroes/${id}/portrait`, { pen }, {});
    await ask('POST', `heroes/${id}/story`, { pen }, {});
    await s.settled(id);
    return ask('POST', `heroes/${id}/offer`, { pen }, {});
  };
  return { ...s, ask, token, id, pen, offered };
}

describe('the studio’s doors', () => {
  it('open to a code, and to nothing else', async () => {
    const { ask, token } = await served({ enterPerHour: 3 });
    expect((await ask('GET', 'table')).status).toBe(401);
    expect((await ask('POST', 'heroes', {}, { table: 'little-book' })).status).toBe(401);
    expect((await ask('GET', 'heroes?table=little-book', { token: 'A'.repeat(22) })).status).toBe(
      401,
    );
    expect((await ask('GET', 'table', { token })).body).toEqual({
      name: 'Стол',
      left: 2,
      funded: true,
    });
    // Codes are not to be guessed: a few tries an hour.
    expect((await ask('POST', 'enter', {}, { code: 'AAAA-BBBB-CCCC' })).status).toBe(404);
    expect((await ask('POST', 'enter', {}, { code: 'AAAA-BBBB-CCCD' })).status).toBe(404);
    expect((await ask('POST', 'enter', {}, { code: 'AAAA-BBBB-CCCE' })).status).toBe(429);
  });

  it('answer no other site, no unknown book, no long letter', async () => {
    const { ask, token, id, pen } = await served();
    const foreign = { token, origin: 'https://elsewhere.test' };
    expect((await ask('POST', 'heroes', foreign, { table: 'little-book' })).status).toBe(403);
    expect((await ask('POST', 'heroes', { token }, { table: 'no-book' })).status).toBe(422);
    expect((await ask('POST', 'heroes', { token }, { table: '../codes' })).status).toBe(422);
    const long = { who: { ...WHO, look: 'я'.repeat(20_000) } };
    expect((await ask('PUT', `heroes/${id}`, { pen }, long)).status).toBe(413);
  });

  it('show a hero in the making to the pen and the master only', async () => {
    const { ask, token, id, pen, codes } = await served();
    expect((await ask('GET', `heroes/${id}`)).status).toBe(404);
    expect((await ask('GET', `heroes/${id}`, { pen: 'A'.repeat(22) })).status).toBe(404);
    expect((await ask('POST', `heroes/${id}/portrait`)).status).toBe(404);
    const stranger = await codes.add('Чужой стол', 2);
    const other = String((await ask('POST', 'enter', {}, { code: stranger.code })).body['token']);
    expect((await ask('GET', `heroes/${id}`, { token: other })).status).toBe(404);
    expect((await ask('GET', 'heroes?table=little-book.2', { token: other })).body).toEqual({
      heroes: [],
    });
    expect((await ask('GET', `heroes/${id}`, { pen })).body).toMatchObject({
      stand: 'making',
      table: 'little-book.2',
    });
    expect((await ask('GET', `heroes/${id}`, { token })).status).toBe(200);
  });

  it('let the player do only what is the player’s', async () => {
    const { ask, id, pen, offered } = await served();
    expect((await ask('POST', `heroes/${id}/offer`, { pen }, {})).status).toBe(409);
    expect((await offered()).body['stand']).toBe('offered');
    for (const what of ['take', 'back', 'paths', 'figure', 'seat'])
      expect((await ask('POST', `heroes/${id}/${what}`, { pen }, {})).status, what).toBe(403);
    expect((await ask('DELETE', `heroes/${id}`, { pen })).status).toBe(403);
    // Handed over: the words are the master's to answer now.
    expect((await ask('PUT', `heroes/${id}`, { pen }, { who: WHO })).status).toBe(409);
    expect((await ask('POST', `heroes/${id}/portrait`, { pen }, {})).status).toBe(409);
  });

  it('never tell the player or the table what only the master may know', async () => {
    const { ask, token, id, pen, offered, settled } = await served();
    await offered();
    await ask('POST', `heroes/${id}/take`, { token }, {});
    await settled(id);
    const mine = await ask('GET', `heroes/${id}`, { token });
    expect(mine.text).toContain(PATHS.bond);
    const seat = { seat: `hero-${'a'.repeat(40)}~${'b'.repeat(22)}` };
    expect(
      (await ask('POST', `heroes/${id}/seat`, { token }, { seat: 'javascript:alert(1)' })).status,
    ).toBe(400);
    expect((await ask('POST', `heroes/${id}/seat`, { token }, seat)).body['stand']).toBe('seated');
    for (const by of [{ pen }, {}]) {
      const { status, text } = await ask('GET', `heroes/${id}`, by);
      expect(status).toBe(200);
      expect(text).toContain(STORY.about);
      for (const hidden of [
        PATHS.bond,
        PATHS.arrival,
        PATHS.beginning,
        PATHS.paths.first.afterDeed,
        'deedAt',
        'никто не решается',
        SECRET,
      ])
        expect(text, hidden).not.toContain(hidden);
    }
    // The player reads their own path, and the table never learns the pen, the code or the seat.
    const table = await ask('GET', `heroes/${id}`);
    expect(table.text).toContain(PATHS.paths.first.deed);
    expect(table.text).not.toMatch(/hero-aaaa|"code"|"pen"|"seat"/);
  });

  it('settle the portrait when the master takes the hero, and give it back with a word', async () => {
    const { ask, token, id, pen, offered, settled, store } = await served();
    await offered();
    await ask('POST', `heroes/${id}/take`, { token }, {});
    const hero = await settled(id);
    expect(hero).toMatchObject({ stand: 'taken', figure: true });
    expect(await store.picture(id, 'face.webp')).toEqual(await store.picture(id, 'p1.webp'));
    const back = await ask('POST', `heroes/${id}/back`, { token }, { word: ' Другое  имя \u202e' });
    expect(back.body).toMatchObject({
      stand: 'making',
      word: 'Другое имя',
      woven: null,
      figure: false,
    });
    expect((await ask('GET', `heroes/${id}`, { pen })).body['word']).toBe('Другое имя');
  });

  it('give pictures by their names, and no other file', async () => {
    const { ask, id, offered } = await served();
    await offered();
    expect((await ask('GET', `pictures/${id}/p1.webp`)).status).toBe(200);
    for (const name of ['p9.webp', 'mini.webp', '..%2f..%2fcodes.json', '../codes.json', 'p1.png'])
      expect((await ask('GET', `pictures/${id}/${name}`)).status, name).toBe(404);
  });

  it('forget a hero whole when the master lets the invitation go', async () => {
    const { ask, token, id, pen, offered, store } = await served();
    await offered();
    expect((await ask('DELETE', `heroes/${id}`, { token })).status).toBe(200);
    expect((await ask('GET', `heroes/${id}`, { pen })).status).toBe(404);
    expect(await store.picture(id, 'p1.webp')).toBeNull();
  });

  it('pay twice for nothing the master hands back unchanged, and make anew what was changed', async () => {
    const { ask, token, id, pen, offered, settled, seen } = await served();
    await offered();
    await ask('POST', `heroes/${id}/take`, { token }, {});
    await settled(id);
    const [images, texts] = [seen.images.length, seen.texts.length];
    await ask('POST', `heroes/${id}/back`, { token }, { word: 'Ещё раз прочти' });
    await ask('POST', `heroes/${id}/offer`, { pen }, {});
    const again = await ask('POST', `heroes/${id}/take`, { token }, {});
    expect(again.body).toMatchObject({ stand: 'taken', figure: true });
    expect(again.text).toContain(PATHS.bond);
    expect([seen.images.length, seen.texts.length]).toEqual([images, texts]);

    await ask('POST', `heroes/${id}/back`, { token }, {});
    await ask(
      'PUT',
      `heroes/${id}`,
      { pen },
      { story: { ...STORY, about: `${STORY.about} Устал.` } },
    );
    await ask('POST', `heroes/${id}/offer`, { pen }, {});
    const changed = await ask('POST', `heroes/${id}/take`, { token }, {});
    expect(changed.body).toMatchObject({ figure: true, woven: null });
    await settled(id);
    expect([seen.images.length, seen.texts.length]).toEqual([images, texts + 1]);
  });

  it('invite no more players than the code has heroes, however many are asked at once', async () => {
    const { ask, token } = await served();
    // One invitation of the two is out already.
    const asked = await Promise.all(
      Array.from({ length: 6 }, () => ask('POST', 'heroes', { token }, { table: 'little-book' })),
    );
    expect(asked.map((x) => x.status).sort()).toEqual([201, 423, 423, 423, 423, 423]);
  });

  it('take the long address of a sheet that carries the whole hero', async () => {
    const { ask, token, id, offered, settled } = await served();
    await offered();
    await ask('POST', `heroes/${id}/take`, { token }, {});
    await settled(id);
    const seat = `hero-${'a'.repeat(1700)}.5~${'b'.repeat(22)}`;
    expect((await ask('POST', `heroes/${id}/seat`, { token }, { seat })).body['seat']).toBe(seat);
    // Said twice, when the first answer was lost: the same hero at the same place.
    expect((await ask('POST', `heroes/${id}/seat`, { token }, { seat })).status).toBe(200);
  });
});
