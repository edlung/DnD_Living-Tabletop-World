import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { libraryBooks } from './sources.ts';

/**
 * A place is shown full screen on the table's television, so every place of a book has a view of it
 * in full size (`reports/LIBRARY_ART_2026-12-27.md`): never a small cut-out of a common sheet, never
 * the battle map from above. The older books keep theirs in `assets/runtime/`; the 36 painted anew in
 * December 2026 in `assets/places/`, with what each was asked for in the manifest beside them.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const books = (await libraryBooks(root)).filter((book) =>
  existsSync(`${root}${book.dir}/assets/places/manifest.json`),
);
interface View {
  readonly key: string;
  readonly file: string;
  readonly sha256: string;
  readonly prompt: string;
}
const read = (path: string): unknown => JSON.parse(readFileSync(`${root}${path}`, 'utf8'));

describe('the painted views of the places', () => {
  it('are there for the 36 books that had only cut-outs', () => {
    expect(books).toHaveLength(36);
  });

  it.each(books.map((book) => [book.id, book] as const))('%s', async (_id, { dir, edition }) => {
    const { places } = read(`${dir}/assets/places/manifest.json`) as { places: View[] };
    const opening = read(`${dir}/illustrations/manifest.json`) as { location: string };
    const { entities } = read(`${dir}/${edition}`) as {
      entities: { key: string; kind: string }[];
    };
    const drawn = read(`${dir}/assets/table/manifest.json`) as {
      pictures: { key: string; kind: string }[];
    };
    const locations = entities.filter((e) => e.kind === 'location').map((e) => e.key);
    // Each place the sheets had a cut-out of, but the one the opening plate shows.
    expect(places.map((view) => view.key).sort()).toEqual(
      drawn.pictures
        .filter((p) => p.kind === 'place' && p.key !== opening.location)
        .map((p) => p.key)
        .sort(),
    );
    for (const view of places) {
      expect(locations).toContain(view.key);
      expect(view.prompt.length).toBeGreaterThan(200);
      const bytes = readFileSync(`${root}${dir}/assets/places/${view.file}`);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(view.sha256);
      const { width, height } = await sharp(bytes).metadata();
      expect([width, height]).toEqual([1536, 1024]);
    }
    // Nothing lies there that the manifest does not name.
    expect(readdirSync(`${root}${dir}/assets/places`).sort()).toEqual(
      ['manifest.json', ...places.map((view) => view.file)].sort(),
    );
  });
});
