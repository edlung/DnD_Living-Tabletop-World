import { beforeEach, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import { storyPlace } from './back.ts';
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
});

it('keeps the last scene while the book is open elsewhere, and only a page of the story', () => {
  keepPlace(book, leaves, 'story', 4);
  expect(storyPlace(book, leaves)).toBe(4);
  keepPlace(book, leaves, 'story', 8);
  expect(storyPlace(book, leaves)).toBeNull();
});
