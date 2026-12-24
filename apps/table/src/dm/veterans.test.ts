import { beforeEach, expect, it, vi } from 'vitest';

import type { Campaign, Hero, Sheet } from '../data.ts';
import { liftKept, ownHeroes } from '../own-heroes.ts';
import type { ShelfBook } from '../packs/library.ts';
import { atTable, chosenLevel } from '../party.ts';
import { copyOf } from './hero-health.ts';
import { bring, pastTables, portraitOf, type Company } from './veterans.ts';

vi.mock('../packs/library.ts', () => ({ openBook: vi.fn(), listBooks: vi.fn() }));

const kept = new Map<string, string>();
const set = (key: string, value: unknown) => kept.set(`ltw-table:${key}`, JSON.stringify(value));
beforeEach(() => {
  kept.clear();
  vi.stubGlobal('localStorage', {
    get length() {
      return kept.size;
    },
    key: (i: number) => [...kept.keys()][i] ?? null,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  });
});

const sheet: Sheet = {
  classes: [{ classId: 'fighter', level: 3 }],
  abilities: { str: 16, dex: 12, con: 16, int: 10, wis: 12, cha: 10 },
  hitPoints: { max: 31, current: 31 },
  ...{ armorClass: 18, speedFt: 30, savingThrows: [], attacksPerAction: 1 },
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  spellcasting: [],
};
const hero = (key: string): Hero => ({
  ...{ key, name: key, description: '', sheet, img: null, mini: null },
  ...{ weapons: [{ id: 'longsword', art: null }], spells: [], items: [] },
});
const names = ['ada', 'bor', 'vera', 'gleb', 'dina'];
const next = (): Campaign =>
  ({
    ...{ id: 'last-orbit', title: 'Последняя Орбита', heroes: names.map(hero), people: [] },
    ...{ magic: true, defaultSize: 5, encounters: [] },
    parties: [{ size: 5, party: names, encounters: [] }],
    chapters: [{ key: 'a', number: 1, title: 'Один', level: 3 }],
  }) as unknown as Campaign;

const company: Company = {
  table: { id: 'thorn-abbey', title: 'Аббатство', group: '', evenings: 8, last: 1 },
  campaign: next(),
  level: 5,
  heroes: ['arina', 'yar'].map((key) => ({
    hero: hero(key),
    own: {
      ...{ name: key, build: 'fighter-defender', face: { book: 'thorn-abbey', hero: key } },
      came: { campaign: 'thorn-abbey', title: 'Аббатство', hero: key, evenings: 8 },
    },
    state: { coins: { gp: 12 }, about: 'Проводница.' },
  })),
};

it('seats those who come, fills the book’s smallest table, and lifts a book nobody has begun', () => {
  expect(bring(next(), company, ['arina', 'yar'])).toEqual(['own-1', 'own-2']);
  const table = atTable(next());
  expect(table.heroes.map((x) => x.key)).toEqual(['ada', 'bor', 'vera', 'own-1', 'own-2']);
  expect(chosenLevel(next())).toBe(5);
  expect(table.chapters[0]?.level).toBe(5);
  // Whole and rested, at the level they came with, with what they had.
  expect(copyOf('last-orbit', 'own-1')).toMatchObject({
    ...{ level: 5, by: 'book' },
    state: { hp: 49, max: 49, coins: { gp: 12 }, about: 'Проводница.' },
  });
  // Called again, one of them is brought anew and not twice.
  bring(next(), company, ['arina']);
  expect(ownHeroes('last-orbit').map((x) => x.key)).toEqual(['own-1', 'own-2']);
});

it('brings what they grew by, and gives each a story nobody else has', () => {
  const rises = [{ at: 4, of: 'fighter', when: Date.now(), up: { con: 2 } }] as const;
  const grown: Company = {
    ...company,
    heroes: company.heroes.map((one) => ({ ...one, state: { ...one.state, rises } })),
  };
  bring(next(), grown, ['arina', 'yar']);
  const arina = atTable(next()).heroes.find((x) => x.key === 'own-1');
  expect(arina?.sheet.hitPoints.max).toBe(54);
  expect(copyOf('last-orbit', 'own-1')?.state.max).toBe(54);
  const tales = ownHeroes('last-orbit').map((x) => x.tale);
  expect(tales).toEqual(['missing', 'escape']);
  // Asked to come once more, they keep the stories they have.
  bring(next(), grown, ['arina', 'yar']);
  expect(ownHeroes('last-orbit').map((x) => x.tale)).toEqual(tales);
});

it('leaves the level of a story that goes on alone', () => {
  set('journal:last-orbit', [
    { at: 1, kind: 'scene', text: 'Сцена', chapter: 1 },
    { at: 2, kind: 'end', text: 'Вечер закончен' },
  ]);
  bring(next(), company, ['arina']);
  expect(chosenLevel(next())).toBe(3);
  expect(liftKept('last-orbit')).toBe(0);
});

it('knows the tables of other books that played an evening, the latest first', () => {
  const books = ['thorn-abbey', 'lighthouse', 'last-orbit'].map((id) => ({
    ...{ id, title: id },
  })) as unknown as ShelfBook[];
  const evening = (at: number) => [
    { at, kind: 'scene', text: 'Сцена', chapter: 1 },
    { at: at + 1, kind: 'end', text: 'Вечер закончен' },
  ];
  set('journal:thorn-abbey', evening(1_000));
  set('journal:lighthouse.2', [...evening(5_000), ...evening(90_000_000)]);
  set('journal:last-orbit', evening(9_000));
  set('journal:gone-book', evening(9_000));
  const found = pastTables('last-orbit.3', books);
  expect(found.map((x) => [x.id, x.evenings])).toEqual([
    ['lighthouse.2', 2],
    ['thorn-abbey', 1],
  ]);
});

it('takes a hero’s looks and trade along, not the errand of the book', () => {
  expect(
    portraitOf(
      'Короткий синий плащ и щит с лестницей. Проводница каменных троп. Ты пришла проверить старый путь.',
    ),
  ).toBe('Короткий синий плащ и щит с лестницей. Проводница каменных троп.');
  expect(portraitOf('Пятнистый плащ. Вы давно знакомы с пансионом.')).toBe('Пятнистый плащ.');
  expect(portraitOf('Без точки')).toBe('Без точки');
});
