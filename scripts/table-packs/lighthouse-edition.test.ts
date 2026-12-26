import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { behind, editionBook, type Book } from './lighthouse-edition.ts';

const shelf = JSON.parse(
  readFileSync('fixtures/campaign-library/lighthouse/book.json', 'utf8'),
) as Book;

describe('the portable Lighthouse', () => {
  it('holds the book of the shelf (node scripts/table-packs/lighthouse-edition.ts)', async () => {
    expect(await behind()).toEqual([]);
  });

  it('refuses a book in which saved games would lose their places', () => {
    const [first, ...rest] = shelf.clues;
    expect(first).toBeDefined();
    expect(() => editionBook({ ...shelf, clues: rest }, shelf, '')).toThrow(/Saved games/);
  });

  it('gives every hero’s throw a number the scene’s words name', () => {
    const book = editionBook(shelf, shelf, '');
    for (const page of book.chapters.flatMap((c) => c.pages)) {
      const named = [...page.check.line.matchAll(/Сл (\d+)/g)].map((m) => Number(m[1]));
      const offered = [...page.check.options.map((o) => o.dc), ...(page['manualDcs'] as number[])];
      for (const dc of offered) expect(named, page.key).toContain(dc);
    }
  });
});
