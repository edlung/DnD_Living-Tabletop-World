import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BUILDS } from './builds/builds.ts';
import { BUILD_WORDS, CLASS_WORDS } from './builds/names.ts';
import type { Campaign, Encounter, Hero, Sheet } from './data.ts';
import { ownCode, readOwnCode, readToldOwn, seatCode, toldOwn } from './own-code.ts';
import {
  buildOf,
  dropOwnHero,
  isOwn,
  keepOwnHero,
  ownAsHero,
  ownHeroes,
  readOwn,
  setLift,
} from './own-heroes.ts';
import { atTable, chooseLevel, pressParty, seatAll, tableSizes } from './party.ts';

const sheet = (classId: string): Sheet => ({
  classes: [{ classId, level: 3 }],
  abilities: { str: 16, dex: 12, con: 16, int: 10, wis: 12, cha: 10 },
  hitPoints: { max: 31, current: 31 },
  ...{ armorClass: 18, speedFt: 30, savingThrows: ['str', 'con'], attacksPerAction: 1 },
  skills: { proficient: ['athletics', 'perception', 'survival'], expertise: [] },
  spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  spellcasting: [],
});
const hero = (key: string, classId = 'fighter'): Hero => ({
  ...{ key, name: key, description: '', sheet: sheet(classId) },
  img: { src: `packs/lighthouse/img/${key}.webp` },
  mini: { src: `packs/lighthouse/img/mini-${key}.webp` },
  ...{ weapons: [{ id: 'longsword', art: { src: 'sword.webp' } }], spells: [], items: [] },
});
const names = ['finn', 'tess', 'asya', 'mika'];
const fight = (size: number): Encounter => ({
  ...{ key: 'mist', title: 'Туман', location: 'pier', trigger: '', map: null },
  battlefield: { width: 10, height: 8 },
  combatants: [
    ...names.slice(0, size).map((entity, y) => ({
      ...{ entity, side: 'party' as const },
      position: { x: 1, y: y + 1 },
    })),
    { entity: 'gull', side: 'hostile' as const, position: { x: 8, y: 3 } },
  ],
  foes: {
    gull: {
      ...{ key: 'gull', name: 'Чайка', description: '', token: null },
      statBlock: {
        ...{ armorClass: 12, hitPoints: { max: 40 }, speedFt: 30, initiativeBonus: 1 },
        abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        attacksPerAction: 1,
        attacks: [
          { name: 'Клюв', bonus: 4, damage: { count: 1, sides: 8, bonus: 2, type: 'piercing' } },
        ],
      },
    },
  },
  gauge: { ...{ kind: 'ordinary' as const, level: 3, heroes: size, rounds: 3, loss: 30 } },
});
const book = (): Campaign =>
  ({
    ...{ id: 'lighthouse', title: 'Маяк', accent: '#dfc5aa', lettering: 'storybook' },
    ...{ heroes: names.map((name) => hero(name)), magic: true, people: [], defaultSize: 4 },
    parties: [3, 4].map((size) => ({
      ...{ size, party: names.slice(0, size), encounters: [fight(size)] },
    })),
    encounters: [fight(4)],
    chapters: [
      { ...{ key: 'a', number: 1, title: 'Один', level: 3 } },
      { ...{ key: 'b', number: 2, title: 'Два', level: 4 } },
    ],
  }) as unknown as Campaign;
const sonya = {
  ...{ name: 'Рыжая Соня', build: 'cleric-healer' },
  face: { book: 'lighthouse', hero: 'tess' },
};

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  });
});

describe('a hero of the table’s own', () => {
  it('is made by the book: its level, the class’s numbers, spells where there is magic', () => {
    const own = { ...sonya, key: 'own-1' };
    const made = ownAsHero(book(), own);
    expect(made.sheet.classes).toEqual([{ classId: 'cleric', level: 3 }]);
    expect(made.sheet.hitPoints.max).toBe(24);
    expect(made.spells.map((x) => x.id)).toEqual(['healing-word', 'detect-magic']);
    expect(made.items.map((x) => x.name)).toEqual(['Кольчужная рубаха', 'Щит']);
    expect(made.mini?.src).toBe('packs/lighthouse/img/mini-tess.webp');
    expect(ownAsHero({ ...book(), magic: false }, own).spells).toEqual([]);
    expect(buildOf(made)).toBe('cleric-healer');
  });

  it('makes a table of five of a book for four: a seat, a count for five, a code', () => {
    expect(tableSizes(book())).toEqual([3, 4]);
    const key = keepOwnHero('lighthouse', sonya);
    expect(key).toBe('own-1');
    expect(tableSizes(book())).toEqual([3, 4, 5]);
    pressParty(atTable(book()), { key });
    const table = atTable(book());
    expect(table.heroes.map((x) => x.key)).toEqual([...names, 'own-1']);
    const [mist] = table.encounters;
    expect(mist?.gauge).toMatchObject({ heroes: 5, recounted: true });
    const seats = mist?.combatants.filter((c) => c.side === 'party') ?? [];
    expect(seats).toHaveLength(5);
    expect(new Set(seats.map((c) => `${String(c.position.x)}:${String(c.position.y)}`)).size).toBe(
      5,
    );
    // Four again: the own hero stays, one of the book's gives the place.
    pressParty(table, { size: '4' });
    expect(atTable(book()).heroes.map((x) => x.key)).toEqual(['finn', 'tess', 'asya', 'own-1']);
  });

  it('gives a key once: a phone may still hold the hero who left', () => {
    keepOwnHero('lighthouse', sonya);
    seatAll(book(), [...names, 'own-1']);
    dropOwnHero('lighthouse', 'own-1');
    expect(ownHeroes('lighthouse')).toEqual([]);
    expect(atTable(book()).heroes.map((x) => x.key)).toEqual(names);
    expect(keepOwnHero('lighthouse', sonya)).toBe('own-2');
    keepOwnHero('lighthouse', { ...sonya, key: 'own-2', name: 'Соня' });
    expect(ownHeroes('lighthouse').map((x) => x.name)).toEqual(['Соня']);
  });

  it('reads nothing but a hero', () => {
    expect(isOwn('own-1')).toBe(true);
    expect(isOwn('own-0')).toBe(false);
    expect(readOwn({ ...sonya, key: 'finn' })).toBeNull();
    expect(readOwn({ ...sonya, key: 'own-1', build: 'emperor' })).toBeNull();
    expect(readOwn({ ...sonya, key: 'own-1', face: { book: '../x', hero: 'y' } })).toBeNull();
  });

  it('goes to a phone in a code, with what fits of what they carry', () => {
    keepOwnHero('lighthouse', sonya);
    localStorage.setItem(
      'ltw-table:herocopy:lighthouse:own-1',
      JSON.stringify({
        ...{ level: 3, at: 1 },
        state: {
          ...{ hp: 24, slots: [], about: 'Пришла с ярмарки.', coins: { gp: 12 } },
          lasting: [{ title: 'По спинам видно', text: 'Иди последней.' }],
          found: Array.from({ length: 30 }, (_, i) => ({
            ...{ id: `f${String(i)}`, name: `Вещь ${String(i)}`, note: 'длинное описание вещи' },
          })),
        },
      }),
    );
    const own = ownHeroes('lighthouse')[0];
    if (!own) throw new Error('nobody');
    const code = ownCode(book(), own);
    expect(code.length).toBeLessThanOrEqual(1700);
    const read = readOwnCode(code);
    expect(read?.own).toEqual(own);
    expect(read?.world).toEqual({ level: 3, plain: false, magic: true, armed: true });
    expect(read?.start).toMatchObject({ about: 'Пришла с ярмарки.', coins: { gp: 12 } });
    const seat = seatCode(book(), own);
    expect(seat.length).toBeLessThan(120);
    expect(readOwnCode(seat)).toMatchObject({ own, book: { id: 'lighthouse' }, world: null });
    expect(readOwnCode('jVNBSxtBFP4ry_TYVYw')).toBeNull();
    seatAll(book(), [...names, 'own-1']);
    expect(readToldOwn(toldOwn(atTable(book())))).toEqual([own]);
  });
});

describe('a book for heroes who came higher than it begins', () => {
  it('rises with them, and comes back down when the master lowers them', () => {
    setLift('lighthouse', 2);
    chooseLevel(book(), 5);
    const table = atTable(book());
    expect(table.chapters.map((c) => c.level)).toEqual([5, 6]);
    expect(table.encounters[0]?.gauge?.level).toBe(5);
    chooseLevel(table, 3);
    expect(atTable(book()).chapters.map((c) => c.level)).toEqual([3, 4]);
  });
});

it('every class and every build has its words', () => {
  expect(Object.keys(BUILD_WORDS).sort()).toEqual(Object.keys(BUILDS).sort());
  expect(Object.keys(CLASS_WORDS).sort()).toEqual(
    [...new Set(Object.values(BUILDS).map((x) => x.classId))].sort(),
  );
});
