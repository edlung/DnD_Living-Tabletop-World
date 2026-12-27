import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { buildBook } from './book.ts';
import { libraryBooks } from './sources.ts';

/**
 * What the table finds can be looked at (ADR 0129): seven finds of each of the 36 books painted anew
 * in December 2026 have a picture in `assets/finds/`, with what each was asked for in the manifest
 * beside them. The others are still words, and the book says nothing of a picture there.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const books = (await libraryBooks(root)).filter((book) =>
  existsSync(`${root}${book.dir}/assets/finds/manifest.json`),
);
interface Find {
  readonly key: string;
  readonly file: string;
  readonly sha256: string;
  readonly prompt: string;
}

describe('the painted finds', () => {
  it('are there for the 36 books', () => {
    expect(books).toHaveLength(36);
  });

  it.each(books.map((book) => [book.id, book] as const))('%s', async (_id, spec) => {
    const folder = `${root}${spec.dir}/assets/finds`;
    const { finds } = JSON.parse(readFileSync(`${folder}/manifest.json`, 'utf8')) as {
      finds: Find[];
    };
    expect(finds).toHaveLength(7);
    const { book } = await buildBook(root, spec, { encode: false });
    const { clues, items } = book as unknown as {
      clues: { key: string; img?: { src: string } }[];
      items: Record<string, unknown>;
    };
    // The book shows the painted ones and no other, and a find is never taken for a thing.
    expect(clues.filter((clue) => clue.img).map((clue) => clue.key)).toEqual(
      clues.map((clue) => clue.key).filter((key) => finds.some((find) => find.key === key)),
    );
    expect(finds.every((find) => clues.some((clue) => clue.key === find.key))).toBe(true);
    expect(clues.filter((clue) => clue.key in items)).toEqual([]);
    for (const find of finds) {
      expect(find.prompt.length).toBeGreaterThan(200);
      const bytes = readFileSync(`${folder}/${find.file}`);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(find.sha256);
      const { width, height } = await sharp(bytes).metadata();
      expect([width, height]).toEqual([1200, 800]);
    }
    expect(readdirSync(folder).sort()).toEqual(
      ['manifest.json', ...finds.map((find) => find.file)].sort(),
    );
  });
});
