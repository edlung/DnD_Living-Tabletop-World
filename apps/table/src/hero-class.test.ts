import { describe, expect, it } from 'vitest';

import type { Hero, Sheet } from './data.ts';
import {
  buildFor,
  buildFromLink,
  buildToLink,
  readClassWord,
  unworn,
  withClass,
} from './hero-class.ts';

const sheet = (classId: string, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId, level: 3 }],
    abilities: { str: 16, dex: 12, con: 16, int: 10, wis: 12, cha: 10 },
    hitPoints: { max: 31, current: 31 },
    armorClass: 18,
    speedFt: 30,
    savingThrows: ['str', 'con'],
    skills: { proficient: ['athletics'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [],
    weapons: ['longsword', 'handaxe'],
    ...more,
  }) as unknown as Sheet;

const hero = (key: string, classId: string, more: Partial<Hero> = {}): Hero => ({
  key,
  name: key,
  description: 'Высокий воин в плаще, поёт у костра.',
  sheet: sheet(classId),
  img: null,
  mini: null,
  weapons: [{ id: 'longsword', art: { src: 'img/sword.webp' } }],
  spells: [],
  items: [
    {
      key: `${key}-gear-armor`,
      name: 'Кольчуга',
      description: 'Тяжёлый доспех: КД 16.',
      img: null,
    },
    {
      key: 'cloak',
      name: 'Плащ',
      description: 'Тёплый плащ. Защищает как лёгкий доспех: КД 11 + Ловкость.',
      img: null,
    },
  ],
  ...more,
});

const wizard = hero('w', 'wizard', {
  spells: [{ id: 'fire-bolt', art: { src: 'img/bolt.webp' } }],
});

describe('a class chosen at the table', () => {
  it('builds the hero anew as the class, for what the book says of the hero', () => {
    expect(buildFor('bard', 'Певица с лютней.')).toBe('bard-minstrel');
    expect(buildFor('bard', 'Ничего особенного.')).toBe('bard-minstrel');
    expect(buildFor('druid', 'Пастух с собакой.')).toBe('druid-shepherd');
    const made = withClass(
      { heroes: [hero('f', 'fighter'), wizard] },
      hero('f', 'fighter'),
      'bard-minstrel',
    );
    expect(made.sheet.classes).toEqual([{ classId: 'bard', level: 3 }]);
    expect(made.sheet.savingThrows).toEqual(['dex', 'cha']);
    expect(made.sheet.armorClass).toBe(13);
    expect(made.sheet.spellSlots.max.slice(0, 2)).toEqual([4, 2]);
    expect(made.spells.map((s) => s.id)).toEqual(['vicious-mockery', 'healing-word']);
    expect(made.weapons.map((w) => w.id)).toEqual(['rapier', 'dagger']);
    expect(made.bookClass).toBe('fighter');
    // The pack's armour goes; the new build's comes, and the cloak loses the words it was given.
    expect(made.items.map((i) => i.key)).toEqual(['f-gear-armor', 'cloak']);
    expect(made.items[0]?.name).toBe('Кожаный доспех');
    expect(made.items[1]?.description).toBe('Тёплый плащ.');
  });

  it('gives no spells in a book whose heroes cast none, and nothing changes for the own class', () => {
    const plainBook = { heroes: [hero('f', 'fighter')] };
    const made = withClass(plainBook, hero('f', 'fighter'), 'bard-minstrel');
    expect(made.sheet.spellcasting).toEqual([]);
    expect(made.spells).toEqual([]);
    const same = hero('f', 'fighter');
    expect(withClass(plainBook, same, 'fighter-striker')).toBe(same);
  });

  it('takes off a Monk’s speed when the Monk becomes another class', () => {
    const monk = hero('m', 'monk', { sheet: sheet('monk', { speedFt: 40 }) });
    expect(withClass({ heroes: [monk] }, monk, 'fighter-defender').sheet.speedFt).toBe(30);
    const fighter = hero('f', 'fighter');
    expect(withClass({ heroes: [fighter] }, fighter, 'monk-open-hand').sheet.speedFt).toBe(40);
  });

  it('rides in the hero’s link, and a word of no magic beside it', () => {
    expect(buildToLink('bard-minstrel', true)).toBe('bard-minstrel');
    expect(buildToLink('bard-minstrel', false)).toBe('bard-minstrel_n');
    expect(buildFromLink('bard-minstrel')).toEqual({ build: 'bard-minstrel', magic: true });
    expect(buildFromLink('bard-minstrel_n')).toEqual({ build: 'bard-minstrel', magic: false });
    expect(buildFromLink('bard-nothing')).toBeNull();
    expect(buildFromLink(undefined)).toBeNull();
    expect(unworn('Кожаная куртка. Средний доспех: КД 14 + Ловкость (до +2).')).toBe(
      'Кожаная куртка.',
    );
  });
});

describe('the book’s word of a class', () => {
  it('takes a build or the book’s own, with the book’s magic, and nothing else', () => {
    expect(readClassWord({ build: 'bard-minstrel', magic: true })).toEqual({
      build: 'bard-minstrel',
      magic: true,
    });
    expect(readClassWord({ build: null, magic: false })).toEqual({ build: null, magic: false });
    expect(readClassWord({ build: 'bard-nothing', magic: true })).toBeNull();
    expect(readClassWord({ build: 'bard-minstrel' })).toBeNull();
    expect(readClassWord({ build: 3, magic: true })).toBeNull();
  });
});
