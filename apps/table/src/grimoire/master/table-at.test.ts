import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Campaign } from '../../data.ts';
import { write } from '../../dm/journal.ts';
import { leavesOf } from '../../dm/leaves.ts';
import { keepPlace } from '../../dm/place.ts';
import { togglePlayedStep } from '../../dm/played.ts';
import type { Desk } from './desk.ts';
import { ahead, elsewhere, here, keepWords, tableAt } from './table-at.ts';

const campaign = {
  id: 'test',
  heroes: [],
  people: [],
  clues: [],
  handouts: [],
  encounters: [],
  chapters: [
    {
      number: 1,
      key: 'one',
      readAloud: 'Дождь.',
      steps: [{ kind: 'do', text: 'Начните.' }],
      pages: [
        {
          key: 'gate',
          title: 'Ворота',
          readAloud: 'Ворота закрыты.',
          steps: [
            { kind: 'do', text: 'Стучат. Ждут.' },
            { kind: 'talk', name: 'Рада', line: '«Кто там?»', optional: true },
            { kind: 'do', text: 'Входят.' },
          ],
        },
      ],
    },
  ],
} as unknown as Campaign;
/** Four steps on two pages; the second one goes on overleaf. */
const PAGES = [
  [
    { i: 0, a: 0, b: 1 },
    { i: 1, a: 0, b: 1 },
  ],
  [
    { i: 1, a: 1, b: 2 },
    { i: 2, a: 0, b: 1 },
    { i: 3, a: 0, b: 1 },
  ],
];
const leaves = leavesOf(campaign);
const SCENE = leaves.findIndex((leaf) => leaf.kind === 'scene');
const deskAt = (sub: number, index = SCENE): Desk =>
  ({ campaign, leaves, pages: new Map([[SCENE, PAGES]]), ui: { index, sub } }) as unknown as Desk;
const begins = () => write(campaign, 'scene', 'Ворота', { begins: true });

describe('where the game is', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      length: 0,
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    });
  });

  it('is nowhere in a book nobody has played', () => {
    expect(tableAt(deskAt(0))).toBeNull();
    expect(elsewhere(deskAt(1))).toBe(false);
  });

  it('stays at its step while the master looks at another page', () => {
    begins();
    keepPlace(campaign, leaves, 'ribbon', SCENE);
    keepWords(deskAt(0), 'ribbon', { i: 0, a: 0 });
    expect(here(deskAt(0))).toBe(true);
    expect(elsewhere(deskAt(1))).toBe(true);
    expect(ahead(deskAt(1))).toBe(true);
    expect(elsewhere(deskAt(0, SCENE - 1))).toBe(true);
    expect(ahead(deskAt(0, SCENE - 1))).toBe(false);
  });

  it('is on both pages of a step that goes on overleaf', () => {
    begins();
    keepPlace(campaign, leaves, 'ribbon', SCENE);
    keepWords(deskAt(0), 'ribbon', { i: 1, a: 0 });
    expect(here(deskAt(0))).toBe(true);
    expect(here(deskAt(1))).toBe(true);
  });

  it('goes on to the next step that waits once its own was played', () => {
    begins();
    keepPlace(campaign, leaves, 'ribbon', SCENE);
    keepWords(deskAt(0), 'ribbon', { i: 1, a: 0 });
    togglePlayedStep(campaign, 'gate', 1);
    // The talk waits for the table to come to it: the game goes past it.
    expect(tableAt(deskAt(0))).toEqual({ index: SCENE, i: 3, a: 0 });
  });
});
