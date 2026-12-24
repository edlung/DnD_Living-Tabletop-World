import type { Campaign, Foe, Hero, Sheet } from '../data.ts';
import { addLine, write } from './edit.ts';
import { bindingOf, companyOf, newStory } from './make.ts';
import type { Field, OwnBook } from './types.ts';

/** A small story and the campaign it is made of, for the tests of this folder. */
const sheet: Sheet = {
  classes: [{ classId: 'fighter', level: 3 }],
  abilities: { str: 16, dex: 12, con: 16, int: 10, wis: 12, cha: 10 },
  hitPoints: { max: 31, current: 31 },
  ...{ armorClass: 18, speedFt: 30, savingThrows: ['str', 'con'], attacksPerAction: 1 },
  skills: { proficient: ['athletics', 'perception', 'survival'], expertise: [] },
  spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  spellcasting: [],
};
const hero = (key: string): Hero => ({
  ...{ key, name: key, description: 'Из другой истории.', sheet, code: 'abc' },
  img: { src: `packs/lighthouse/img/${key}.webp`, thumb: `packs/lighthouse/img/${key}.t.webp` },
  mini: { src: `packs/lighthouse/img/mini-${key}.webp` },
  ...{ weapons: [{ id: 'longsword', art: null }], spells: [], items: [] },
});
export const lighthouse: Campaign = {
  ...{ id: 'lighthouse', title: 'Маяк', accent: '#dfc5aa', lettering: 'tale' },
  ...{ brief: {}, world: {}, worldMap: null, places: {}, people: [], items: {} },
  materials: { paper: 'packs/lighthouse/img/paper.webp' },
  ui: { 'dice-d20': 'packs/lighthouse/ui/dice-d20.webp' },
  cover: { src: 'packs/lighthouse/img/cover.webp' },
  heroes: ['finn', 'tess', 'asya', 'mika', 'oran'].map(hero),
  ...{ encounters: [], chapters: [], clues: [], handouts: [] },
};
export const gull: Foe = {
  ...{ key: 'lighthouse-gull', name: 'Чайка', description: '' },
  token: { src: 'packs/lighthouse/img/token-gull.webp' },
  statBlock: {
    ...{ armorClass: 12, hitPoints: { max: 40 }, speedFt: 30, initiativeBonus: 1 },
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    attacksPerAction: 1,
    attacks: [
      { name: 'Клюв', bonus: 4, damage: { count: 1, sides: 8, bonus: 2, type: 'piercing' } },
    ],
  },
};
export const pier: Field = {
  name: 'Причал',
  map: { src: 'packs/lighthouse/img/pier.webp', grid: [10, 8] },
  battlefield: { width: 10, height: 8, difficult: [{ x: 4, y: 3 }], cover: [] },
  party: [
    [1, 2],
    [1, 3],
  ],
  foes: [[8, 3]],
};
export const RADA = {
  ...{ key: 'f-1', name: 'Рада', look: 'Высокая, в мокром плаще.', secret: 'Ждёт сына.' },
  img: { src: 'packs/lighthouse/img/rada.webp' },
  mini: { src: 'packs/lighthouse/img/mini-rada.webp' },
};

/** The first scene (`s-2`) with one line of every kind; answers the lines' keys by their kind. */
export function sample(): {
  readonly book: OwnBook;
  readonly at: Readonly<Record<string, string>>;
} {
  let book: OwnBook = {
    ...newStory('Мост', bindingOf(lighthouse), companyOf(lighthouse), 1000),
    id: 'mine-test1',
    places: [
      {
        ...{ key: 'p-1', name: 'Трактир', description: 'Чёрный ход за печью.' },
        img: { src: 'packs/lighthouse/img/inn.webp' },
      },
    ],
    people: [RADA],
  };
  const at: Record<string, string> = {};
  for (const kind of ['do', 'say', 'roll', 'find', 'letter', 'fight'] as const) {
    const made = addLine(book, 's-2', kind);
    if (!made) throw new Error(kind);
    [at[kind], book] = made;
  }
  const words: Readonly<Record<string, string>> = {
    'night:n-1:title': 'Туман',
    'scene:s-2:title': 'У стойки',
    'scene:s-2:place': 'p-1',
    'scene:s-2:aloud': 'Дверь открывается сама.',
    'scene:s-2:end': 'Герои идут к мосту.',
    [`line:${at['do'] ?? ''}:text`]: 'Гаснет свет',
    [`line:${at['say'] ?? ''}:person`]: 'f-1',
    [`line:${at['say'] ?? ''}:text`]: 'Мост открыт до полуночи.',
    [`line:${at['roll'] ?? ''}:text`]: 'Разглядеть гостя',
    [`line:${at['roll'] ?? ''}:other`]: 'Он оборачивается',
    [`line:${at['find'] ?? ''}:name`]: 'Шапка',
    [`line:${at['find'] ?? ''}:more`]: 'Её носил сын Рады.',
    [`line:${at['letter'] ?? ''}:name`]: 'Записка',
    [`line:${at['letter'] ?? ''}:text`]: 'Не пейте.',
  };
  for (const [address, text] of Object.entries(words)) book = write(book, address, text);
  const war = { field: pier, foes: [{ ...gull, count: 2 }], strength: 'light' as const };
  return {
    at,
    book: {
      ...book,
      nights: book.nights.map((night) => ({
        ...night,
        scenes: night.scenes.map((scene) => ({
          ...scene,
          lines: scene.lines.map((line) => (line.kind === 'fight' ? { ...line, war } : line)),
        })),
      })),
    },
  };
}
