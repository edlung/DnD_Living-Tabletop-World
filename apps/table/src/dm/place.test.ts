import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Campaign } from '../data.ts';
import type { Leaf } from './leaves.ts';
import { keepPlace, placeOf } from './place.ts';

const book = { id: 'test' } as Campaign;
const leaves = (heroes: number): Leaf[] => [
  { kind: 'title' },
  { kind: 'contents' },
  { kind: 'chapter', chapter: 1 },
  { kind: 'scene', chapter: 1, page: 0 },
  ...Array.from({ length: heroes }, (_, index): Leaf => ({ kind: 'heroes', index })),
  { kind: 'fight', encounter: 'dock-keepers' },
  { kind: 'clues' },
];
let map: Map<string, string>;

beforeEach(() => {
  map = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  });
});

describe('where the book was left (offline Stage 1540)', () => {
  it('finds the same spread again when the book’s leaves moved', () => {
    const four = leaves(2);
    keepPlace(book, four, 'ribbon', 6);
    expect(four[6]).toEqual({ kind: 'fight', encounter: 'dock-keepers' });
    // A party of six: a heroes' spread more before the fights.
    const six = leaves(3);
    expect(placeOf(book, six, 'ribbon')).toBe(7);
    expect(six[7]).toEqual({ kind: 'fight', encounter: 'dock-keepers' });
    expect(placeOf(book, four, 'page')).toBeNull();
  });

  it('falls back to the number for a place kept before, and stays inside the book', () => {
    map.set('ltw-table:page:test', '3');
    expect(placeOf(book, leaves(2), 'page')).toBe(3);
    map.set('ltw-table:page:test', '99');
    expect(placeOf(book, leaves(2), 'page')).toBe(7);
    // A spread the book no longer has: the number again.
    map.set('ltw-table:pagekey:test', '"scene:9:9"');
    map.set('ltw-table:page:test', '2');
    expect(placeOf(book, leaves(2), 'page')).toBe(2);
  });

  it('keeps both the number and the key', () => {
    keepPlace(book, leaves(2), 'page', 3);
    expect(map.get('ltw-table:page:test')).toBe('3');
    expect(map.get('ltw-table:pagekey:test')).toBe('"scene:1:0"');
    keepPlace(book, leaves(2), 'page', 42);
    expect(map.get('ltw-table:page:test')).toBe('3');
  });
});
