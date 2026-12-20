import { beforeEach, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import { storyPlace, storyTarget } from './back.ts';
import type { Leaf } from './leaves.ts';
import { keepPlace } from './place.ts';

const book = { id: 'test', chapters: [] } as unknown as Campaign;
const leaves: Leaf[] = [
  { kind: 'title' },
  { kind: 'contents' },
  { kind: 'chapter', chapter: 1 },
  { kind: 'scene', chapter: 1, page: 0 },
  { kind: 'scene', chapter: 1, page: 1 },
  { kind: 'ending', chapter: 1 },
  { kind: 'chapter', chapter: 2 },
  { kind: 'fight', encounter: 'road' },
  { kind: 'clues' },
];

beforeEach(() => {
  const map = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  });
});

it('knows no place in the story before the table opened one', () => {
  expect(storyPlace(book, leaves)).toBeNull();
  // «История» then opens the first evening, or the ribbon's.
  expect(storyTarget(book, leaves, 8, null)).toBe(2);
  expect(storyTarget(book, leaves, 8, 6)).toBe(6);
});

it('«История» leads back to the last scene from outside the story', () => {
  keepPlace(book, leaves, 'story', 4);
  expect(storyPlace(book, leaves)).toBe(4);
  expect(storyTarget(book, leaves, 8, null)).toBe(4);
  expect(storyTarget(book, leaves, 7, 2)).toBe(4);
});

it('inside the story «История» opens the evening’s opening, as before', () => {
  keepPlace(book, leaves, 'story', 4);
  expect(storyTarget(book, leaves, 4, null)).toBe(2);
  expect(storyTarget(book, leaves, 6, null)).toBe(6);
});
