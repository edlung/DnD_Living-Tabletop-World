import { describe, expect, it } from 'vitest';
import { Hub, cardsOf, readTell, readKept } from './hub.ts';
import { readSeat } from './recipients.ts';

const room = cardsOf('A'.repeat(22));
const gift = {
  v: 1,
  campaign: 'lighthouse.1',
  to: 'finn',
  kind: 'gift',
  body: { id: 'abcd1234', note: 'фонарь' },
};
const saved = { v: 1, campaign: gift.campaign, hero: 'finn', at: 7, level: 3, state: { hp: 11 } };
function setup() {
  const hub = new Hub();
  const connect = (hero?: string, campaign = gift.campaign) => {
    const seat = hero ? { hero, campaign } : null;
    const data: string[] = [];
    const joined = hub.join(room, {
      seat,
      send: (_type, msg) => {
        data.push(msg);
      },
    });
    if (!joined.ok) throw Error('unexpected limit');
    return { data, leave: joined.leave };
  };
  const send = (message: object = gift) => hub.post(room, 'a', JSON.stringify(message), 'tell');
  return { connect, send, hub };
}

describe('addressed delivery', () => {
  it('makes no guess when a sheet supplies incomplete or duplicate parameters', () => {
    const seat = (value: string) => readSeat(new URLSearchParams(value));
    expect(seat('campaign=c&hero=finn')).toEqual({ campaign: 'c', hero: 'finn' });
    expect(seat('')).toBeNull();
    for (const bad of [
      'hero=finn',
      'campaign=c',
      'campaign=&hero=finn',
      'campaign=c&hero=finn&hero=tess',
      'campaign=c&campaign=d&hero=finn',
      'campaign=c&hero=' + 'a'.repeat(81),
    ])
      expect(seat(bad)).toBeUndefined();
  });
  it('only sends a private word and restore to the matching campaign and hero', () => {
    const { connect, send, hub } = setup();
    const wrong = [connect('tess'), connect('mika'), connect('finn', 'lighthouse.10'), connect()];
    expect(send()).toEqual({ ok: true, heard: 0 });
    const target = connect('finn');
    expect(send()).toEqual({ ok: true, heard: 1 });
    expect(hub.post(room, 'a', JSON.stringify(saved), 'restore')).toEqual({ ok: true, heard: 1 });
    expect(target.data).toEqual([JSON.stringify(gift), JSON.stringify(saved)]);
    expect(wrong.flatMap((x) => x.data)).toEqual([]);
    target.leave();
    expect(send()).toEqual({ ok: true, heard: 0 });
  });
  it('refuses a personal gift on two open sheets, keeps duplicate warnings and resumes when one leaves', () => {
    const { connect, send } = setup();
    const a = connect('finn'),
      b = connect('finn'),
      other = connect('tess');
    expect(send()).toEqual({ ok: true, heard: 0, ambiguous: true });
    expect(a.data.length + b.data.length).toBe(0);
    expect(send({ ...gift, kind: 'twice', body: {} })).toEqual({ ok: true, heard: 2 });
    b.leave();
    b.leave();
    expect(send()).toEqual({ ok: true, heard: 1 });
    expect(a.data.length).toBe(2);
    expect(b.data.length).toBe(1);
    expect(other.data.length).toBe(0);
  });
  it('retains explicit group gifts and older listeners for public events only', () => {
    const { connect, send } = setup();
    const a = connect('finn'),
      b = connect('tess'),
      old = connect(),
      notHere = connect('finn', 'other');
    expect(send({ ...gift, to: null })).toEqual({ ok: true, heard: 3 });
    expect(send({ ...gift, kind: 'ask', body: {} })).toEqual({ ok: true, heard: 1 });
    expect([a, b, old, notHere].map((x) => x.data.length)).toEqual([2, 1, 1, 0]);
  });
  it('does not turn a missing personal route or unsupported addressed format into a broadcast', () => {
    const parse = (x: object) => readTell(JSON.stringify(x));
    expect(parse({ ...gift, to: undefined })).toBeNull();
    expect(parse({ ...gift, v: 2, to: null })).toBeNull();
    expect(parse({ ...gift, v: 2 })).toBe(parse(gift));
    expect(parse({ ...gift, v: 3 })).toBeNull();
    expect(readKept(JSON.stringify({ ...saved, v: 2 }), true)).toBe(
      readKept(JSON.stringify(saved), true),
    );
    expect(readKept(JSON.stringify({ ...saved, v: 2 }))).toBeNull();
  });
});
