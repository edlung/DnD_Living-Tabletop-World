import { expect, it } from 'vitest';

import type { Campaign, Encounter, Hero } from '../data.ts';
import type { Fighter } from '../link.ts';
import { attackOf, attacksOf, heroAttacks } from './fight-attacks.ts';

const sheet = {
  abilities: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 8 },
  classes: [{ classId: 'fighter', level: 3 }],
};
const hero = {
  key: 'bran',
  name: 'Бран',
  sheet,
  weapons: [
    { id: 'longsword', art: null },
    { id: 'shortbow', art: null },
    { id: 'no-such-weapon', art: null },
  ],
} as unknown as Hero;
const campaign = { heroes: [hero], encounters: [] } as unknown as Campaign;
const encounter = {
  foes: { thug: { key: 'thug', statBlock: { attacks: [{ name: 'Дубина', bonus: 3 }] } } },
} as unknown as Encounter;
const figure = (more: Partial<Fighter>): Fighter =>
  ({ id: 'bran', source: 'bran', kind: 'hero', ...more }) as Fighter;

it('shapes a hero’s weapons as attacks the book can roll', () => {
  expect(heroAttacks(hero)).toEqual([
    {
      name: 'Длинный меч',
      bonus: 5,
      reachFt: 5,
      damage: { count: 1, sides: 8, bonus: 3, type: 'рубящий' },
    },
    {
      name: 'Короткий лук',
      bonus: 4,
      kind: 'ranged',
      normalRangeFt: 80,
      longRangeFt: 320,
      damage: { count: 1, sides: 6, bonus: 2, type: 'колющий' },
    },
  ]);
});

it('offers them only while the DM keeps the hero, and still finds one by its index', () => {
  expect(attacksOf(campaign, encounter, figure({ byDm: true }))).toHaveLength(2);
  expect(attacksOf(campaign, encounter, figure({ byDm: false }))).toEqual([]);
  expect(attackOf(campaign, encounter, figure({}), 1)?.name).toBe('Короткий лук');
  expect(attackOf(campaign, encounter, figure({}), null)).toBeNull();
  const thug = figure({ id: 'thug', source: 'thug', kind: 'foe' });
  expect(attacksOf(campaign, encounter, thug)).toEqual([{ name: 'Дубина', bonus: 3 }]);
});
