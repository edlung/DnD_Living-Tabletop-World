import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { buildBook } from './book.ts';
import { libraryBooks } from './sources.ts';

/**
 * A hero and a person of the book are shown as large as a page and on the table's television, so
 * each has a portrait in full size (`reports/LIBRARY_ART_2026-12-27.md`), never only a small card cut
 * out of a common sheet. The 36 books painted anew in December 2026 keep theirs in
 * `assets/portraits/`, with what each was asked for in the manifest beside them.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const books = (await libraryBooks(root)).filter((book) =>
  existsSync(`${root}${book.dir}/assets/portraits/manifest.json`),
);
interface Portrait {
  readonly key: string;
  readonly file: string;
  readonly sha256: string;
  readonly prompt: string;
}

describe('the painted portraits', () => {
  it('are there for the 36 books that had only cards', () => {
    expect(books).toHaveLength(36);
  });

  it.each(books.map((book) => [book.id, book] as const))('%s', async (_id, spec) => {
    const folder = `${root}${spec.dir}/assets/portraits`;
    const { portraits } = JSON.parse(readFileSync(`${folder}/manifest.json`, 'utf8')) as {
      portraits: Portrait[];
    };
    const { book } = await buildBook(root, spec, { encode: false });
    const shown = book as unknown as { heroes: { key: string }[]; people: { key: string }[] };
    // Every hero and everybody the book tells of.
    expect(portraits.map((one) => one.key).sort()).toEqual(
      [...shown.heroes, ...shown.people].map((one) => one.key).sort(),
    );
    for (const one of portraits) {
      expect(one.prompt.length).toBeGreaterThan(200);
      const bytes = readFileSync(`${folder}/${one.file}`);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(one.sha256);
      const { width, height } = await sharp(bytes).metadata();
      expect([width, height]).toEqual([800, 1200]);
    }
    expect(readdirSync(folder).sort()).toEqual(
      ['manifest.json', ...portraits.map((one) => one.file)].sort(),
    );
  });
});
