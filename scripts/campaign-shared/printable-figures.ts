import { readFileSync } from 'node:fs';

import type { LibraryPicture } from '../campaign-library/catalog.ts';

/** Each unique miniature gets its own physical counter, including opponents and
 * playable heroes that only appear when the group chooses another edition. */
export function printableFigures(slug: string, opponentsOnly = false) {
  const root = new URL('../../fixtures/campaign-library/' + slug + '/', import.meta.url);
  const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
  const library = JSON.parse(read('library.json')) as {
    book: { illustrations: string };
    pictures: Pick<LibraryPicture, 'subjects' | 'file' | 'purpose' | 'source'>[];
    variants: { id: string; file: string }[];
  };
  const names = new Map<string, string>();
  for (const variant of library.variants) {
    const pkg = JSON.parse(read(variant.file)) as { entities: { key: string; name: string }[] };
    for (const entity of pkg.entities) names.set(variant.id + '/' + entity.key, entity.name);
  }
  const prefix = library.book.illustrations.split('assets/story-art/')[0];
  if (!prefix?.endsWith('/' + slug + '/')) throw Error('Invalid location for ' + slug);
  return library.pictures
    .filter(
      (p) => p.purpose === 'figure' && (!opponentsOnly || p.file.startsWith('encounter-actor-')),
    )
    .map((p) => {
      const [edition, keys] =
        Object.entries(p.subjects).find(([, subjects]) => subjects.length > 0) ?? [];
      const key = keys?.[0];
      const name = edition && key && names.get(edition + '/' + key);
      if (!name || !p.source.startsWith(prefix)) throw Error('Missing printable figure ' + p.file);
      return { name, path: p.source.slice(prefix.length) };
    });
}

export function opponentFigures(slug: string, esc: (value: string) => string) {
  return printableFigures(slug, true)
    .map(
      ({ name, path }) =>
        '<img class="art token" src="' +
        esc(path) +
        '" alt="' +
        esc(name) +
        '" title="' +
        esc(name) +
        '" loading="lazy">',
    )
    .join('');
}
