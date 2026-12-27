import { expect, it } from 'vitest';

import { bestWords, fitOf, tableOf, type Fit } from './fit.ts';
import { shelfWords, toldAt } from './shelf-words.ts';
import type { ShelfEntry } from './shelf.ts';

const fit: Fit = {
  best: [4, 5],
  want: ['first', 'riddle'],
  for: 'Тем, кто играет впервые.',
  not: 'хочется долгой истории',
  at: { '3': 'троим хватает', '6-7': 'делитесь на пары' },
  master: 'минуты расписаны',
};

it('says how a book plays at a table of so many', () => {
  const sizes = [3, 4, 5, 6, 7];
  expect(toldAt(fit, sizes, 4)).toBe('самый удобный стол');
  expect(toldAt(fit, sizes, 3)).toBe('троим хватает');
  expect(toldAt(fit, sizes, 7)).toBe('делитесь на пары');
  expect(toldAt({ ...fit, best: [3] }, sizes, 3)).toBe('самый удобный стол; троим хватает');
  expect(toldAt({ ...fit, best: [4] }, sizes, 5)).toBe('книга написана и для такого стола');
  expect(toldAt(fit, sizes, 8)).toBe('готовых героев в книге 7: остальные сядут со своими');
  expect(bestWords(fit)).toBe('вчетвером или впятером');
  expect(bestWords({ ...fit, best: [4, 5, 7] })).toBe('вчетвером, впятером или всемером');
  expect(tableOf('6-7', sizes)).toBe('вшестером и больше');
  expect(tableOf('5-6', sizes)).toBe('впятером–вшестером');
  expect(tableOf('3', sizes)).toBe('втроём');
});

it('reads whom a book suits, and does without it', () => {
  expect(fitOf(fit)).toEqual(fit);
  expect(fitOf(undefined)).toBeNull();
  expect(fitOf({ best: [4] })).toBeNull();
  expect(fitOf({ ...fit, want: ['first', 'loud'], at: { '3': 7 } })).toMatchObject({
    want: ['first'],
    at: {},
  });
});

it('finds a book by whom it suits', () => {
  const book = { title: 'Книга', intent: '', duration: '', sizes: [3], fit };
  expect(shelfWords(book as unknown as ShelfEntry)).toContain('новичкам');
  expect(shelfWords(book as unknown as ShelfEntry)).toContain('разгадать тайну');
});
