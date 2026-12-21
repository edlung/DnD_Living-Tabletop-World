import { expect, it } from 'vitest';
import type { Campaign } from '../data.ts';
import { routeChoices } from './path.ts';
import { postcardDefaults, postcardPages } from './postcards.ts';
import { paceMarkup } from './pace.ts';

const book = {
  id: 'lighthouse',
  chapters: Array.from({ length: 9 }, (_, i) => ({
    number: i + 1,
    ...(i >= 2 && i <= 7 ? { freeOrder: 'islands' } : {}),
  })),
} as unknown as Campaign;
it('offers alternate islands from the gateway and after an out-of-order visit', () => {
  expect(routeChoices(book, 2).map((x) => x.number)).toEqual([3, 4, 5, 6, 7, 8]);
  expect(routeChoices(book, 5).map((x) => x.number)).toContain(3);
  expect(routeChoices(book, 1)).toEqual([]);
});
it('can compose postcards only from confirmed public decisions', () => {
  const lines = ['Яблоко Пому', 'Тихий час', 'Сделка на Базаре'].map((s, i) => ({
    at: i,
    kind: 'note' as const,
    text: 'секрет',
    bright: 'end:' + s,
    chapter: 3 + i,
  }));
  const words = postcardDefaults(book, [...lines, { at: 5, kind: 'note', text: 'План мастера' }]);
  expect(words.join(' ')).toContain('Яблоко Пому');
  expect(words).toHaveLength(3);
  expect(JSON.stringify(postcardPages(words))).not.toMatch(/секрет|План мастера|___/);
  expect(postcardPages(['', '', ''])).toHaveLength(0);
});
it('distinguishes scenes from an evening including breaks', () => {
  expect(
    paceMarkup({ elapsed: 10, from: 0, to: 35, off: 0, total: 140 }, '180–240 минут с паузами'),
  ).toContain('180–240');
});
