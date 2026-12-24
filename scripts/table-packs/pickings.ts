import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import type { Campaign } from '../../apps/table/src/data.ts';
import { resolvePaths } from '../../apps/table/src/packs/paths.ts';
import { pickingsOf, together, type Pickings } from '../../apps/table/src/story/pickings.ts';

/**
 * Writes `packs/pickings.json` (ADR 0124): what the books laid out for the page lend to a story of the
 * master's own. Called by the pack builder; by hand for packs that are there already:
 *
 *   node scripts/table-packs/pickings.ts [apps/table/public/packs]
 */
export async function writePickings(dir: string): Promise<Pickings> {
  const books: Campaign[] = [];
  for (const id of (await readdir(dir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()) {
    const text = await readFile(join(dir, id, 'book.json'), 'utf8').catch(() => null);
    if (text !== null)
      books.push(resolvePaths(JSON.parse(text) as Campaign, (path) => `packs/${id}/${path}`));
  }
  const all = together(books.map(pickingsOf));
  await writeFile(join(dir, 'pickings.json'), JSON.stringify(all));
  return all;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const all = await writePickings(process.argv[2] ?? join(root, 'apps/table/public/packs'));
  process.stdout.write(
    `${String(all.places.length)} places, ${String(all.people.length)} people, ${String(all.foes.length)} creatures, ${String(all.fields.length)} boards\n`,
  );
}
