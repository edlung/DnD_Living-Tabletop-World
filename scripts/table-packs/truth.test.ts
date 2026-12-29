import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { Campaign } from '../../apps/table/src/data.ts';
import { truthOf } from '../../apps/table/src/dm/master-sheet.ts';
import { libraryBooks } from './sources.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const books = await libraryBooks(root);

/** «Вся правда» begins with what really happened: seven books of 55 had no such words (2026-12-29). */
describe('the truth of every book', () => {
  it('is looked for in the whole library', () => {
    expect(books).toHaveLength(55);
  });
  it.each(books.map((book) => book.id))('%s says it on its master’s sheet', (id) => {
    const book = JSON.parse(
      readFileSync(`${root}fixtures/campaign-library/${id}/book.json`, 'utf8'),
    ) as Campaign;
    expect(truthOf(book)).not.toEqual([]);
  });
});
