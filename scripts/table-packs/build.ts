import { createHash } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { encodePack, type PackSource } from '../../apps/table/src/packs/format.ts';
import { pathsIn } from '../../apps/table/src/packs/paths.ts';
import { shelfOf, type ShelfEntry } from '../../apps/table/src/packs/shelf.ts';
import { buildBook } from './book.ts';
import { writePickings } from './pickings.ts';
import { libraryBooks } from './sources.ts';

/**
 * Makes the table's book packs (offline Stage 1210; docs/OFFLINE_TABLE_PLAN.md §8.2):
 *
 *   node scripts/table-packs/build.ts [--books a,b] [--starter id] [--out dir]
 *
 * Without `--books` it makes every library book (`sources.ts`).
 *
 * Each book becomes `<out>/<id>.ltwbook` (one file the DM adds to the table); the starter book is
 * also laid out as files under `apps/table/public/packs/<id>/` with `packs/index.json`, so the app
 * ships with it and works offline from its first open. `--library` lays out every book so (offline
 * Stage 1330): the DM's app carries the whole library, and the web version keeps a book for play
 * without a network when the DM asks (`packs/<id>/files.json`); `packs/precache.json` names the
 * starter books its service worker keeps from the first open; `packs/pickings.json` is what all of them
 * lend to a story of the master's own (`pickings.ts`). A book that names a picture its pack lacks
 * fails the build. Paths are the repository's, wherever it is run from.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const { values } = parseArgs({
  options: {
    books: { type: 'string' },
    starter: { type: 'string', default: 'lighthouse' },
    library: { type: 'boolean', default: false },
    out: { type: 'string', default: 'apps/table/packs-out' },
  },
});
const wanted = values.books ? new Set(values.books.split(',')) : null;
// `--starter all` (or a list) ships several books in the app: a test build that walks them all.
const starterIds = new Set(values.starter.split(','));
const isFirst = (id: string) => starterIds.has('all') || starterIds.has(id);
const isStarter = (id: string) => values.library || isFirst(id);
const books = (await libraryBooks(root)).filter((book) => !wanted || wanted.has(book.id));
const starterDir = join(root, 'apps/table/public/packs');
await rm(starterDir, { recursive: true, force: true });

await mkdir(join(root, values.out), { recursive: true });
const starters: ShelfEntry[] = [];
const first: string[] = [];
for (const spec of books) {
  const { book, pictures } = await buildBook(root, spec);
  const text = new TextEncoder().encode(JSON.stringify(book));
  // The pictures count too: one painted anew under its old name reaches the copies kept for play
  // without a network, and a story of the master's own that borrowed it goes on showing it.
  const drawn = [...pictures.files.values()].sort((a, b) => a.path.localeCompare(b.path));
  const mark = createHash('sha256').update(text);
  for (const file of drawn) mark.update(file.path).update(file.bytes);
  const version = mark.digest('hex').slice(0, 12);
  const missing = [...pathsIn(book)].filter((path) => !pictures.files.has(path));
  if (missing.length)
    throw new Error(`${spec.id}: the book names pictures its pack lacks: ${missing.join(', ')}`);
  const files: PackSource[] = [
    { path: 'book.json', type: 'application/json', bytes: text },
    ...drawn,
  ];
  const pack = encodePack({ id: spec.id, title: book.title, version }, files);
  await writeFile(join(root, values.out, `${spec.id}.ltwbook`), pack);
  if (isStarter(spec.id)) {
    const dir = join(starterDir, spec.id);
    await rm(dir, { recursive: true, force: true });
    for (const file of files) {
      await mkdir(dirname(join(dir, file.path)), { recursive: true });
      await writeFile(join(dir, file.path), file.bytes);
    }
    await writeFile(join(dir, 'files.json'), JSON.stringify(files.map((file) => file.path)));
    starters.push(shelfOf(book, version));
    if (isFirst(spec.id)) first.push(spec.id);
  }
  const megabytes = (pack.length / 1024 / 1024).toFixed(1);
  process.stdout.write(
    `${spec.id}: ${String(files.length)} files, ${megabytes} MB, version ${version}\n`,
  );
}
if (starters.length) {
  // The starter books first: the first open keeps them, and they are the way in.
  const order = (entry: ShelfEntry) => (first.includes(entry.id) ? 0 : 1);
  await writeFile(
    join(starterDir, 'index.json'),
    JSON.stringify([...starters].sort((a, b) => order(a) - order(b))),
  );
  await writeFile(join(starterDir, 'precache.json'), JSON.stringify(first));
  await writePickings(starterDir);
}
