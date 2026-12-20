import { describe, expect, it } from 'vitest';

import { Hub, readPost, readStatus, ROOM } from './hub.ts';

const room = 'AAAAAAAAAAAAAAAAAAAAAA';
const limits = {
  listenersPerRoom: 2,
  listeners: 3,
  rooms: 2,
  postsPerAddress: 3,
  postsPerRoom: 4,
};

describe('the relay hub', () => {
  it('passes a post to the listeners of its room only and says how many heard it', () => {
    const hub = new Hub(limits, () => 0);
    const a: string[] = [];
    const b: string[] = [];
    hub.join(room, { send: (_e, d) => a.push(d) });
    hub.join('BBBBBBBBBBBBBBBBBBBBBB', { send: (_e, d) => b.push(d) });
    expect(hub.post(room, '1.1.1.1', 'x')).toEqual({ ok: true, heard: 1 });
    expect(a).toEqual(['x']);
    expect(b).toEqual([]);
    expect(hub.post('CCCCCCCCCCCCCCCCCCCCCC', '1.1.1.1', 'y')).toEqual({ ok: true, heard: 0 });
  });

  it('limits listeners per room, rooms and listeners in all, and frees them on leave', () => {
    const hub = new Hub(limits, () => 0);
    const one = hub.join(room, { send: () => undefined });
    expect(hub.join(room, { send: () => undefined }).ok).toBe(true);
    expect(hub.join(room, { send: () => undefined }).ok).toBe(false);
    expect(hub.join('BBBBBBBBBBBBBBBBBBBBBB', { send: () => undefined }).ok).toBe(true);
    expect(hub.join('CCCCCCCCCCCCCCCCCCCCCC', { send: () => undefined }).ok).toBe(false);
    expect(hub.listeners).toBe(3);
    if (one.ok) {
      one.leave();
      one.leave();
    }
    expect(hub.listeners).toBe(2);
    expect(hub.join('CCCCCCCCCCCCCCCCCCCCCC', { send: () => undefined }).ok).toBe(false);
  });

  it('refuses posts beyond the minute limits and allows them again a minute later', () => {
    let now = 0;
    const hub = new Hub(limits, () => now);
    for (let i = 0; i < 3; i += 1) expect(hub.post(room, 'a', 'x').ok).toBe(true);
    expect(hub.post(room, 'a', 'x')).toEqual({ ok: false, reason: 'busy' });
    expect(hub.post(room, 'b', 'x').ok).toBe(true);
    expect(hub.post(room, 'c', 'x')).toEqual({ ok: false, reason: 'busy' });
    now = 60_000;
    expect(hub.post(room, 'a', 'x').ok).toBe(true);
  });
});

describe('a post', () => {
  const good = { v: 1, campaign: 'lighthouse', who: 'Финн', title: 'Атлетика', result: { a: 1 } };

  it('is written anew with only its known parts', () => {
    const text = readPost(JSON.stringify({ ...good, extra: 'no' }));
    expect(text && JSON.parse(text)).toEqual(good);
  });

  it('is refused when it is not the shape a card sends', () => {
    expect(readPost('not json')).toBeNull();
    expect(readPost('[]')).toBeNull();
    expect(readPost(JSON.stringify({ ...good, v: 2 }))).toBeNull();
    expect(readPost(JSON.stringify({ ...good, who: 'x'.repeat(121) }))).toBeNull();
    expect(readPost(JSON.stringify({ ...good, result: [] }))).toBeNull();
    expect(readPost(JSON.stringify({ ...good, campaign: 5 }))).toBeNull();
  });

  it('names a room as 22 base64url characters', () => {
    expect(ROOM.test(room)).toBe(true);
    expect(ROOM.test('short')).toBe(false);
    expect(ROOM.test('AAAAAAAAAAAAAAAAAAAA/A')).toBe(false);
  });
});

describe('a hero’s status through the relay', () => {
  const status = { v: 1, campaign: 'c', hero: 'finn', hp: 12, max: 31, saves: { ok: 0, fail: 0 } };

  it('says which device speaks when the word is well-formed, and nothing else new', () => {
    expect(
      JSON.parse(readStatus(JSON.stringify({ ...status, device: 'a1b2c3d4e5' })) ?? ''),
    ).toEqual({ ...status, device: 'a1b2c3d4e5' });
    for (const device of ['A1B2C3', 'x', 'a'.repeat(17), 7, null])
      expect(JSON.parse(readStatus(JSON.stringify({ ...status, device, extra: 1 })) ?? '')).toEqual(
        status,
      );
    expect(JSON.parse(readStatus(JSON.stringify(status)) ?? '')).toEqual(status);
  });
});
