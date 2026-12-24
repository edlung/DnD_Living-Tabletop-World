import { expect, it } from 'vitest';

import type { Campaign, Encounter, Hero } from '../data.ts';
import type { Fighter } from '../link.ts';
import { attackOf, attacksOf, burstsOf, heroAttacks, sneakOf } from './fight-attacks.ts';

const sheet = {
  abilities: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 8 },
  classes: [{ classId: 'fighter', level: 3 }],
  spellcasting: [],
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
  spells: [],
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

it('gives a hero without a phone the spells of the class, after the weapons', () => {
  const wizard = {
    key: 'emil',
    name: 'Эмиль',
    sheet: {
      ...sheet,
      abilities: { ...sheet.abilities, int: 16 },
      classes: [{ classId: 'wizard', level: 5 }],
      spellcasting: [{ classId: 'wizard', ability: 'int' }],
      spellSlots: { max: [4, 3, 2] },
    },
    weapons: [{ id: 'dagger', art: null }],
    spells: [{ id: 'fire-bolt' }, { id: 'fireball' }],
  } as unknown as Hero;
  const names = heroAttacks(wizard).map((a) => a.name);
  expect(names[0]).toBe('Кинжал');
  expect(names).toContain('Огненный снаряд');
  // A cantrip grows with the level: two dice at the fifth.
  expect(heroAttacks(wizard).find((a) => a.name === 'Огненный снаряд')).toMatchObject({
    bonus: 6,
    longRangeFt: 120,
    damage: { count: 2, sides: 10 },
  });
  expect(burstsOf(wizard).find((b) => b.name === 'Огненный шар')).toMatchObject({
    save: 'dex',
    dc: 14,
    formula: '8к6',
  });
  expect(burstsOf(hero)).toEqual([]);
});

it('throws a dagger twenty feet, and strikes with it near', () => {
  const rogue = { ...hero, weapons: [{ id: 'dagger', art: null }] } as unknown as Hero;
  expect(heroAttacks(rogue)[0]).toMatchObject({ reachFt: 5, normalRangeFt: 20, longRangeFt: 60 });
});

it('adds a Rogue’s dice to a light arm only, twice on a critical hit', () => {
  const rogue = {
    ...hero,
    sheet: { ...sheet, classes: [{ classId: 'rogue', level: 5 }] },
  } as unknown as Hero;
  expect(sneakOf(rogue, 'Рапира', false)).toBe('3к6');
  expect(sneakOf(rogue, 'Короткий лук', true)).toBe('6к6');
  expect(sneakOf(rogue, 'Боевой молот', false)).toBeNull();
  expect(sneakOf(hero, 'Рапира', false)).toBeNull();
});
