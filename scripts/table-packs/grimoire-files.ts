import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

import type { Plugin } from 'vite';

/**
 * Writes `dist/grimoire/files.json` (ADR 0118): the dress of every campaign, its folder's pictures
 * with a mark of what is in each. Seventy megabytes together, so they stay out of the first open:
 * a dress is kept with its book (`apps/table/src/grimoire/keep.ts`). The page itself, the pictures
 * every book uses and the starter book's dress are the offline worker's (`offline-worker.ts`).
 */
export type Dresses = Readonly<Record<string, Readonly<Record<string, string>>>>;

/** Sorts files by the book whose dress they are; what is nobody's is left out. */
export function dressesOf(files: Readonly<Record<string, string>>): Dresses {
  const books: Record<string, Record<string, string>> = {};
  for (const [path, mark] of Object.entries(files)) {
    const book = /^grimoire\/books\/([^/]+)\//.exec(path)?.[1];
    if (book) (books[book] ??= {})[path] = mark;
  }
  return books;
}

export function grimoireFiles(): Plugin {
  let out = 'dist';
  return {
    name: 'ltw:grimoire-files',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      sequential: true,
      order: 'pre',
      async handler() {
        const inside = await readdir(join(out, 'grimoire/books'), {
          withFileTypes: true,
          recursive: true,
        });
        const files: Record<string, string> = {};
        for (const entry of inside.filter((x) => x.isFile())) {
          const full = join(entry.parentPath, entry.name);
          const hash = createHash('sha256').update(await readFile(full));
          files[relative(out, full).split(sep).join('/')] = hash.digest('hex').slice(0, 10);
        }
        const sorted = Object.fromEntries(
          Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)),
        );
        await writeFile(join(out, 'grimoire/files.json'), JSON.stringify(dressesOf(sorted)));
      },
    },
  };
}
