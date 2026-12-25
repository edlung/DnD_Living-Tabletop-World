import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';

let count = 0;
/** Writes a file whole or not at all: aside first, then renamed. */
export async function writeWhole(path: string, data: string | Uint8Array): Promise<void> {
  const aside = `${path}.${String(process.pid)}.${String(++count)}.tmp`;
  await writeFile(aside, data);
  await rename(aside, path);
}

const missing = (error: unknown): boolean =>
  (error as { code?: unknown } | null)?.code === 'ENOENT';

/** A file's text, or null when there is none; any other trouble is thrown, never taken for nothing. */
export async function readText(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

/** One change of a thing at a time, in the order they were asked for. */
export class Turns {
  readonly #last = new Map<string, Promise<unknown>>();
  take<T>(key: string, work: () => Promise<T>): Promise<T> {
    const before = this.#last.get(key) ?? Promise.resolve();
    const mine = before.then(work, work);
    const settled = mine.catch(() => undefined);
    this.#last.set(key, settled);
    void settled.then(() => {
      if (this.#last.get(key) === settled) this.#last.delete(key);
    });
    return mine;
  }
}

const STALE_MS = 10_000;
/**
 * Work on a file that another process changes too: the server and the owner's command line. A folder can be
 * made only once, so it is the lock; one left behind by a crash is taken away after a while.
 */
export async function alone<T>(path: string, work: () => Promise<T>): Promise<T> {
  const lock = `${path}.lock`;
  for (let tries = 0; ; tries += 1) {
    try {
      await mkdir(lock);
      break;
    } catch (error) {
      if ((error as { code?: unknown }).code !== 'EEXIST' || tries > 600) throw error;
      const made = await stat(lock).catch(() => null);
      if (made && Date.now() - made.mtimeMs > STALE_MS)
        await rm(lock, { recursive: true, force: true });
      else await new Promise((done) => setTimeout(done, 25));
    }
  }
  try {
    return await work();
  } finally {
    await rm(lock, { recursive: true, force: true });
  }
}
