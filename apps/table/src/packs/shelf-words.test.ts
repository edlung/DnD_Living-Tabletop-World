import { expect, it } from 'vitest';

import { fold, hasStems } from '../stem.ts';
import { lengthWords, shelfWords, suitsTable, tableWords } from './shelf-words.ts';
import type { ShelfEntry } from './shelf.ts';

const book = (more: Partial<ShelfEntry>): ShelfEntry =>
  ({ title: 'Глухой хор', intent: '', duration: '', sizes: [3, 4], ...more }) as ShelfEntry;
const finds = (entry: ShelfEntry, words: string): boolean =>
  hasStems(fold(shelfWords(entry)), fold(words));

it('says how long a book is and for how many, in words', () => {
  expect(lengthWords({ duration: '8 сессий; Около трёх часов: три сцены' })).toBe('8 вечеров');
  expect(lengthWords({ duration: '12 вечеров по 2,5–3,5 часа' })).toBe('12 вечеров');
  expect(lengthWords({ duration: 'Один вечер, 2–3 часа' })).toBe('один вечер');
  expect(tableWords([3, 4])).toBe('3–4 игрока');
  expect(tableWords([1])).toBe('1 игрок');
  expect(suitsTable([3, 4], 4)).toBe('book');
  expect(suitsTable([3, 4], 5)).toBe('own');
  expect(suitsTable([5, 6], 4)).toBeNull();
});

it('finds a book by what a master asks for', () => {
  expect(finds(book({ genre: 'Готический хоррор' }), 'ужасы')).toBe(true);
  expect(finds(book({ duration: 'Один вечер, 2–3 часа' }), 'один вечер')).toBe(true);
  expect(finds(book({ genre: 'Детективный нуар' }), 'расследование')).toBe(true);
  expect(finds(book({ genre: 'Детективный нуар' }), 'космос')).toBe(false);
});
