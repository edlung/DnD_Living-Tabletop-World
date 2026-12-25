import { describe, expect, it } from 'vitest';

import type { HeroLike, Stats } from '../../apps/table/src/fight/balance.ts';
import { rollFights, seeded } from './dice.ts';

const fighter: HeroLike = {
  sheet: {
    classes: [{ classId: 'fighter', level: 3 }],
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
    armorClass: 16,
    hitPoints: { max: 28 },
  },
  weapons: [{ id: 'longsword' }],
};
const foe: Stats = {
  armorClass: 12,
  hitPoints: { max: 11 },
  attacksPerAction: 1,
  attacks: [
    { name: 'Копьё', bonus: 3, damage: { count: 1, sides: 6, bonus: 1, type: 'piercing' } },
  ],
};
const crowd = (number: number) =>
  Object.fromEntries(Array.from({ length: number }, (_, i) => [String(i), foe]));
const four = [fighter, fighter, fighter, fighter];

describe('fights rolled with dice', () => {
  it('gives the same answer for the same seed', () => {
    const odds = () => rollFights(four, 3, crowd(3), 'ordinary', 200, seeded(7));
    expect(odds()).toEqual(odds());
  });

  it('an ordinary fight lasts a few rounds and is won', () => {
    const odds = rollFights(four, 3, crowd(3), 'ordinary', 500);
    expect(odds.rounds).toBeGreaterThan(3);
    expect(odds.rounds).toBeLessThan(6);
    expect(odds.loss).toBeGreaterThan(0.25);
    expect(odds.loss).toBeLessThan(0.5);
    expect(odds.lost).toBeLessThan(0.05);
  });

  it('a crowd bigger than the party costs more than three foes for four heroes', () => {
    const odds = (number: number) => rollFights(four, 3, crowd(number), 'ordinary', 800);
    expect(odds(7).rounds).toBeGreaterThan(odds(3).rounds);
    expect(odds(7).loss).toBeGreaterThan(odds(3).loss);
  });
});
