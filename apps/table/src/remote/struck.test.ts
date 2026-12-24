import { describe, expect, it } from 'vitest';
import type { FightState, LogLine } from '../link.ts';
import { freshBlows, readStruck, struckOf } from './struck.ts';

const fight = (round: number, log: readonly LogLine[]): FightState => ({
  ...{ encounter: 'dock', round, turn: 0, fighters: [] },
  log,
});
const blow = (round: number, to: string, by?: string): LogLine => ({
  ...{ round, text: `${to}: −7 хитов (3/22)`, to, amount: 7 },
  ...(by ? { by } : {}),
});

describe('what the table sees of a blow', () => {
  it('tells on whom and from whom, never how hard', () => {
    const told = struckOf(fight(2, [blow(1, 'gull'), blow(2, 'gull', 'finn')]));
    expect(told).toEqual({ n: 2001, last: [{ at: 'gull', by: 'finn' }] });
    expect(JSON.stringify(told)).not.toMatch(/7|22/);
  });

  it('shows each blow once, all of one stroke together, and none that was taken back', () => {
    const one = struckOf(fight(1, [blow(1, 'gull')]));
    const three = struckOf(fight(1, [blow(1, 'gull'), blow(1, 'rat'), blow(1, 'crab')]));
    expect(freshBlows(undefined, one).map((x) => x.at)).toEqual(['gull']);
    expect(freshBlows(one, three).map((x) => x.at)).toEqual(['rat', 'crab']);
    expect(freshBlows(three, three)).toEqual([]);
    expect(freshBlows(three, one)).toEqual([]);
    expect(freshBlows(three, struckOf(fight(2, [blow(2, 'rat')]))).map((x) => x.at)).toEqual([
      'rat',
    ]);
  });

  it('forgets a blow a phone declined, and passes on what was told already', () => {
    expect(struckOf(fight(1, [{ ...blow(1, 'finn'), accepted: 0 }]))).toBeUndefined();
    const struck = { n: 1001, last: [{ at: 'gull' }] };
    expect(struckOf({ encounter: 'dock', round: 1, turn: 0, fighters: [], struck })).toBe(struck);
  });

  it('reads a far book’s word field by field', () => {
    expect(
      readStruck({ n: 1002, last: [{ at: 'gull', by: 'finn', amount: 9 }, { by: 'x' }] }),
    ).toEqual({ n: 1002, last: [{ at: 'gull', by: 'finn' }] });
    for (const bad of [null, 'x', { n: -1, last: [] }, { n: 1.5, last: [{ at: 'a' }] }, { n: 1 }])
      expect(readStruck(bad)).toBeUndefined();
  });
});
