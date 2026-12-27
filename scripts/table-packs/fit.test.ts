import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { fitOf, noteAt, together, WANTS } from '../../apps/table/src/packs/fit.ts';
import { libraryBooks } from './sources.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
// A book for one has no table of two: the second is its master's companion (ADR 0115).
const books = (await libraryBooks(root)).map((book) => ({
  id: book.id,
  sizes: (book.parties ?? []).map((party) => party.size).filter((size) => size !== 2),
}));

describe('whom each book of the shelf suits', () => {
  const all = JSON.parse(
    readFileSync(`${root}campaigns/interface/table-fit.json`, 'utf8'),
  ) as Record<string, unknown>;

  it('stand for each book of the shelf and no other', () => {
    expect(Object.keys(all).sort()).toEqual(books.map((book) => book.id).sort());
  });

  it.each(books)('$id: complete, short, and of its own tables', ({ id, sizes }) => {
    const told = fitOf(all[id]);
    if (!told) throw new Error('nothing is said of this book');
    // Nothing unknown was dropped on the way.
    expect(told).toEqual(all[id]);
    expect(told.best.length).toBeGreaterThan(0);
    for (const n of told.best) expect(sizes).toContain(n);
    expect(told.want.length).toBeGreaterThan(0);
    expect(new Set(told.want).size).toBe(told.want.length);
    // A card on the shelf holds a sentence, not a paragraph; the parts after a colon have no stop.
    expect(told.for).toMatch(/^[А-ЯЁ].{40,170}\.$/u);
    for (const part of [told.not, told.master, ...Object.values(told.at)])
      expect(part).toMatch(/^[а-яё0-9].{8,138}[^.]$/u);
    // «Мастеру:» and «Втроём:» have their colon already.
    for (const part of [told.master, ...Object.values(told.at)]) expect(part).not.toContain(':');
    for (const key of Object.keys(told.at)) {
      const [from = 0, to = from] = key.split('-').map(Number);
      expect(to).toBeGreaterThanOrEqual(from);
      for (let n = from; n <= to; n += 1) {
        expect(sizes).toContain(n);
        expect(noteAt(told, n)).toBe(told.at[key]);
      }
      expect(together(from)).not.toBe('');
    }
    // The table everyone fears, the smallest and the largest, never goes without a word.
    const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
    for (const n of [least, most])
      expect(told.best.includes(n) || noteAt(told, n) !== '').toBe(true);
  });

  it('offer something for every wish', () => {
    for (const [want] of WANTS)
      expect(books.some((book) => fitOf(all[book.id])?.want.includes(want))).toBe(true);
  });
});
