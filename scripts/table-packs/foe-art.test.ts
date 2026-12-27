import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { buildBook } from './book.ts';
import { libraryBooks } from './sources.ts';

/**
 * Every foe and every hero has a picture of their own: no two foes of one fight share a picture,
 * and no foe or hero is without one. Every fight has its painted ground but the few named here.
 */

type Picture = { src: string } | null;
interface Fight {
  key: string;
  title: string;
  map: Picture;
  foes: Record<string, { token: Picture }>;
}

/** Fights on ground no painter has seen yet (`reports/LIBRARY_ART_2026-12-27.md`): the list only shrinks. */
const UNPAINTED: Readonly<Record<string, readonly string[]>> = {
  'clockwork-carnival': ['Ступня у Рубежа'],
  'ember-crown': ['Вылазка к Жаровне', 'Пролом у Угольной башни'],
  'last-orbit': ['Строка первая'],
};

const root = fileURLToPath(new URL('../../', import.meta.url));
const books = await libraryBooks(root);

describe('foe and hero art', () => {
  it.each(books.map((book) => [book.id, book] as const))('%s', async (_id, spec) => {
    const { book } = await buildBook(root, spec, { encode: false });
    const b = book as unknown as {
      heroes: { key: string; img: Picture; mini: Picture }[];
      parties: { size: number; encounters: Fight[] }[];
    };
    const problems: string[] = [];
    for (const party of b.parties)
      for (const fight of party.encounters) {
        const seen = new Map<string, string>();
        for (const [key, foe] of Object.entries(fight.foes)) {
          if (!foe.token) problems.push(`${fight.key}: ${key} has no picture`);
          else if (seen.has(foe.token.src))
            problems.push(`${fight.key}: ${key} and ${seen.get(foe.token.src)} share a picture`);
          else seen.set(foe.token.src, key);
        }
      }
    for (const hero of b.heroes) {
      if (!hero.img) problems.push(`hero ${hero.key} has no portrait`);
      if (!hero.mini) problems.push(`hero ${hero.key} has no figurine`);
    }
    expect([...new Set(problems)]).toEqual([]);
    const bare = b.parties.flatMap((party) => party.encounters.filter((fight) => !fight.map));
    expect([...new Set(bare.map((fight) => fight.title))]).toEqual(UNPAINTED[spec.id] ?? []);
  });
});
