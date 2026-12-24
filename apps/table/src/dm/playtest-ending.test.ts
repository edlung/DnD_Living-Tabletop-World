import { expect, it } from 'vitest';
import type { Campaign } from '../data.ts';
import { routeChoices } from './path.ts';
import { postcardDefaults, postcardPages } from './postcards.ts';
import { paceWords } from './pace.ts';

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
  expect(JSON.stringify(words.map(postcardPages))).not.toMatch(/секрет|План мастера|___/);
  expect(postcardPages('', 0)).toHaveLength(0);
});
it('says how the evening goes against the plan', () => {
  const plan = { elapsed: 40, from: 35, to: 70, total: 140 };
  expect(paceWords({ ...plan, off: 0 })).toBe('в графике');
  expect(paceWords({ ...plan, off: 12 })).toBe('отстаёте на 12 мин');
  expect(paceWords({ ...plan, off: -9 })).toBe('опережаете на 9 мин');
});
