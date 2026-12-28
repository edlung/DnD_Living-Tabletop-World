import { describe, expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import { truthOf } from './master-sheet.ts';

const book = (text: string): Campaign =>
  ({ chapters: [{ number: 1, guide: [{ title: 'Лист мастера: законы', text }] }] }) as never;
const long = 'слова, которых хватает, чтобы сказать, что произошло на самом деле, целиком.';

describe('what stands behind a story, by its own sheet', () => {
  it('takes the truth first, a law only when nothing plainer is written', () => {
    expect(truthOf(book(`Закон. ${long}\nПравда. ${long}\nЧасы. ${long}`))).toEqual([
      `Правда. ${long}`,
    ]);
    expect(truthOf(book(`Закон. ${long}\nЧасы. ${long}`))).toEqual([`Закон. ${long}`]);
  });

  it('does not take the way to shorten the book for its truth, and may have nothing to say', () => {
    expect(truthOf(book(`Коротко. Семь вечеров: без 4. ${long}`))).toEqual([]);
    expect(truthOf(book(`Часы. ${long}`))).toEqual([]);
  });
});
