import { beforeEach, describe, expect, it } from 'vitest';
import type { Campaign } from '../../data.ts';
import { foundLine, keyed, nightsOf } from './lists.ts';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name: string) => kept.get(name) ?? null,
      setItem: (name: string, value: string) => kept.set(name, value),
    },
  });
});
const place = (key: string, img = true) => ({
  key,
  name: key,
  description: '',
  img: img ? { src: key } : null,
});
const campaign = {
  id: 'thorn-abbey',
  chapters: [
    { number: 1, title: 'Ворота', clues: ['rings', 'bowl'], pages: [] },
    { number: 2, title: 'Река', clues: ['bowl', 'key'], pages: [] },
    { number: 3, title: 'Сад', clues: [], pages: [] },
  ],
  clues: ['rings', 'bowl', 'key', 'feather'].map((key) => ({ key, name: key })),
  places: Object.fromEntries(
    [place('valley', false), place('yard'), place('mill'), place('cave')].map((x) => [x.key, x]),
  ),
  worldMap: {
    src: 'map',
    pins: [
      { place: 'mill', x: 0.1, y: 0.1 },
      { place: 'yard', x: 0.5, y: 0.5 },
    ],
  },
} as unknown as Campaign;

describe('what the table found in the whole story', () => {
  it('stands by the first evening that names it, and what none names comes last', () => {
    expect(nightsOf(campaign).map((x) => [x.n, x.clues.map((c) => c.key)])).toEqual([
      [1, ['rings', 'bowl']],
      [2, ['key']],
      [0, ['feather']],
    ]);
  });

  it('is counted out of all the book hides', () => {
    expect(foundLine(campaign)).toBe('0 из 4');
    kept.set('ltw-table:found:thorn-abbey', JSON.stringify(['bowl']));
    expect(foundLine(campaign)).toBe('1 из 4');
  });
});

describe('the land', () => {
  it('is keyed as the map is, then what has a picture and no mark on it', () => {
    expect(keyed(campaign).map((x) => x.key)).toEqual(['mill', 'yard', 'cave']);
  });
});
