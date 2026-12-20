import { describe, expect, it } from 'vitest';

import { parse, roll } from '../roll.ts';
import { readRemoteRoll } from './message.ts';
import { splitRoom, withRoom } from './room.ts';

const words = (values: number[]) => () => values.shift() ?? 0;
const sent = (result = roll(parse('1к20+5', 'Атлетика'), words([16]))) => ({
  v: 1,
  campaign: 'lighthouse',
  who: 'Финн Меднолист · проверка',
  title: 'Атлетика',
  result,
});

describe('a player’s roll read back by the DM’s book', () => {
  it('keeps the dice, the hero and the title and counts the total itself', () => {
    const read = readRemoteRoll(sent(), 'lighthouse');
    expect(read?.who).toBe('Финн Меднолист · проверка');
    expect(read?.title).toBe('Атлетика');
    expect(read?.result.dice).toEqual([{ sides: 20, value: 17 }]);
    expect(read?.result.total).toBe(22);
    expect(read?.result.id.startsWith('remote-')).toBe(true);
  });

  it('never trusts a total or a natural 20 it was sent', () => {
    const forged = { ...sent().result, total: 99, natural: 'twenty' as const };
    const read = readRemoteRoll(sent(forged), 'lighthouse');
    expect(read?.result.total).toBe(22);
    expect(read?.result.natural).toBeNull();
  });

  it('counts advantage from the die kept', () => {
    const spec = { ...parse('1к20+2', 'Скрытность'), mode: 'advantage' as const };
    const read = readRemoteRoll(sent(roll(spec, words([3, 19]))), 'lighthouse');
    expect(read?.result.total).toBe(22);
    expect(read?.result.natural).toBe('twenty');
  });

  it('refuses another book, a wrong face, a die that cannot drop and oversized parts', () => {
    const base = sent();
    expect(readRemoteRoll(base, 'white-ash')).toBeNull();
    expect(
      readRemoteRoll(sent({ ...base.result, dice: [{ sides: 20, value: 21 }] }), 'lighthouse'),
    ).toBeNull();
    expect(
      readRemoteRoll(sent({ ...base.result, dice: [{ sides: 7 as 6, value: 1 }] }), 'lighthouse'),
    ).toBeNull();
    expect(
      readRemoteRoll(
        sent({ ...base.result, dice: [{ sides: 20, value: 5, dropped: true }] }),
        'lighthouse',
      ),
    ).toBeNull();
    expect(
      readRemoteRoll(
        sent({ ...base.result, dice: Array.from({ length: 31 }, () => ({ sides: 6, value: 1 })) }),
        'lighthouse',
      ),
    ).toBeNull();
    expect(readRemoteRoll({ ...base, who: 'x'.repeat(121) }, 'lighthouse')).toBeNull();
    expect(readRemoteRoll(sent({ ...base.result, modifier: 1000 }), 'lighthouse')).toBeNull();
    expect(readRemoteRoll(sent({ ...base.result, id: '<script>' }), 'lighthouse')).toBeNull();
    expect(readRemoteRoll('nonsense', 'lighthouse')).toBeNull();
  });
});

describe('the room in an address', () => {
  const room = 'AbCdEfGhIjKlMnOpQrStUv';

  it('rides after the fragment and comes off again', () => {
    expect(splitRoom(`#${withRoom('hero-abc.5', room)}`)).toEqual({
      fragment: '#hero-abc.5',
      room,
    });
    expect(splitRoom('#player-lighthouse-finn')).toEqual({
      fragment: '#player-lighthouse-finn',
      room: null,
    });
  });

  it('drops a room that is not 22 base64url characters', () => {
    expect(splitRoom('#hero-abc~short')).toEqual({ fragment: '#hero-abc', room: null });
  });
});
