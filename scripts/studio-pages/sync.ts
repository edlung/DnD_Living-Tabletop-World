import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { EDITION, Edition } from './edition.ts';
import { studioPages } from './pages.ts';

const textOf = (path: string): Promise<string | null> => readFile(path, 'utf8').catch(() => null);
const sizeOf = async (path: string): Promise<number> =>
  (await stat(path).catch(() => null))?.size ?? -1;

/** The kept pages whose numbers are not the packs'; `write` brings them up to date. */
export async function behindPages(root: string, write = false): Promise<string[]> {
  const stale: string[] = [];
  for (const [file, text] of await studioPages(root)) {
    if ((await textOf(join(root, file))) === text) continue;
    stale.push(file);
    if (write) await writeFile(join(root, file), text);
  }
  return stale;
}

async function put(root: string, to: string, from: string): Promise<void> {
  await mkdir(dirname(to), { recursive: true });
  await copyFile(join(root, from), to);
}

/**
 * The files of the illustrated edition that differ from what the kept pages make of it, are missing
 * or are not reachable any more. A picture is compared by its size: it is never edited in place.
 */
export async function behindEdition(root: string, write = false): Promise<string[]> {
  const stale: string[] = [];
  const files = new Edition(root).files();
  for (const [path, made] of files) {
    const to = join(root, EDITION, path);
    if ('text' in made) {
      if ((await textOf(to)) === made.text) continue;
      stale.push(path);
      if (write) {
        await mkdir(dirname(to), { recursive: true });
        await writeFile(to, made.text);
      }
    } else if (made.copy !== `${EDITION}/${path}`) {
      const drawn = path.endsWith('.svg') || path.endsWith('.md');
      const same = drawn
        ? (await textOf(to)) === (await textOf(join(root, made.copy)))
        : (await sizeOf(to)) === (await sizeOf(join(root, made.copy)));
      if (same) continue;
      stale.push(path);
      if (write) await put(root, to, made.copy);
    }
  }
  const listed = await readdir(join(root, EDITION), { recursive: true, withFileTypes: true });
  for (const entry of listed) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name).slice(join(root, EDITION).length + 1);
    if (files.has(path)) continue;
    stale.push(path);
    if (write) await rm(join(root, EDITION, path));
  }
  return stale;
}
