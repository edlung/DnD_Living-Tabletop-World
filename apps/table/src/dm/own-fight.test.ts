import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import { rollInitiative } from './fight-lineup.ts';
import {
  allFights,
  figureOf,
  fightOf,
  foeKinds,
  forgetOwnFight,
  isOwnFight,
  keepOwnFight,
} from './own-fight.ts';

/** A `localStorage` of the test's own. */
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

const foe = (key: string, name: string, max: number) => ({
  key,
  name,
  description: '',
  token: null,
  statBlock: {
    armorClass: 12,
    hitPoints: { max },
    speedFt: 30,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    initiativeBonus: 1,
    attacksPerAction: 1,
    attacks: [
      { name: 'Удар', bonus: 3, damage: { count: 1, sides: 6, bonus: 1, type: 'slashing' } },
    ],
  },
});
const hero = (key: string) => ({
  key,
  name: key,
  weapons: [{ id: 'longsword' }],
  sheet: {
    classes: [{ classId: 'fighter', level: 3 }],
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
    armorClass: 16,
    hitPoints: { max: 28 },
  },
});
const book = (): Campaign =>
  ({
    id: 'demo',
    heroes: [hero('anna'), hero('boris'), hero('vera')],
    people: [],
    encounters: [
      {
        key: 'yard',
        title: 'Двор',
        location: 'yard',
        trigger: 'Когда откроют ворота.',
        battlefield: { width: 10, height: 8 },
        map: { src: 'yard.webp', grid: [10, 8] },
        combatants: [
          { entity: 'anna', side: 'party', position: { x: 1, y: 2 } },
          { entity: 'boris', side: 'party', position: { x: 1, y: 3 } },
          { entity: 'vera', side: 'party', position: { x: 1, y: 4 } },
          { entity: 'rat-1', side: 'hostile', position: { x: 8, y: 3 } },
        ],
        foes: { 'rat-1': foe('rat-1', 'Крыса 1', 9), 'rat-2': foe('rat-2', 'Крыса 2', 9) },
      },
      {
        key: 'hall',
        title: 'Зал',
        location: 'hall',
        trigger: '',
        battlefield: { width: 12, height: 12 },
        map: null,
        combatants: [],
        foes: { guard: foe('guard', 'Стражник', 20) },
      },
    ],
  }) as unknown as Campaign;

it('offers each kind of creature once, whatever the book numbered', () => {
  expect(foeKinds(book()).map((x) => x.name)).toEqual(['Крыса', 'Стражник']);
});

it('lays the chosen crowd on the chosen field, each on a square of its own', () => {
  const campaign = book();
  const key = keepOwnFight(campaign, {
    field: 'yard',
    strength: 'ordinary',
    foes: { 'rat-1': 3, guard: 1 },
  });
  expect(isOwnFight(key)).toBe(true);
  const fight = fightOf(campaign, key);
  expect(fight?.map?.src).toBe('yard.webp');
  // The book's word of when its own fight begins is not this one's.
  expect(fight?.trigger).toBe('');
  const state = fight && rollInitiative(campaign, fight);
  expect(state?.fighters.map((f) => f.name).sort()).toEqual(
    ['anna', 'boris', 'vera', 'Крыса 1', 'Крыса 2', 'Крыса 3', 'Стражник'].sort(),
  );
  expect(new Set(state?.fighters.map((f) => `${String(f.x)}:${String(f.y)}`)).size).toBe(7);
  expect(state?.fighters.every((f) => f.x < 10 && f.y < 8)).toBe(true);
});

it('counts a skirmish lighter than a hard fight for the same crowd', () => {
  const campaign = book();
  const loss = (strength: 'light' | 'ordinary' | 'hard') =>
    fightOf(campaign, keepOwnFight(campaign, { field: 'hall', strength, foes: { guard: 2 } }))
      ?.gauge?.loss ?? 0;
  const [light, ordinary, hard] = [loss('light'), loss('ordinary'), loss('hard')];
  expect(light).toBeGreaterThan(0);
  expect(light).toBeLessThan(ordinary);
  expect(ordinary).toBeLessThan(hard);
});

it('is known on a device that has only the book, by its field, and forgotten when put away', () => {
  const [mine, theirs] = [book(), book()];
  const key = keepOwnFight(mine, { field: 'yard', strength: 'light', foes: { guard: 1 } });
  expect(allFights(mine)).toHaveLength(3);
  forgetOwnFight(mine, key);
  expect(allFights(mine)).toHaveLength(2);
  // Another device never had the list: the board is still the yard's.
  expect(fightOf(theirs, key)?.map?.src).toBe('yard.webp');
  expect(fightOf(theirs, 'nothing')).toBeNull();
});

it('finds the figure of a second one of a kind and of a person who came to blows', () => {
  const campaign = {
    ...book(),
    people: [{ key: 'north', name: 'Норт', img: { src: 'north.webp' }, mini: null }],
  } as unknown as Campaign;
  const [first] = campaign.encounters;
  Object.assign(first?.foes['rat-1'] ?? {}, { token: { src: 'rat.webp' } });
  expect(figureOf(campaign, 'rat-1#3')).toBe('rat.webp');
  expect(figureOf(campaign, 'person:north')).toBe('north.webp');
  expect(figureOf(campaign, 'nobody')).toBeNull();
});
