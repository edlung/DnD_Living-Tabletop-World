import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Tables kept by a code (offline Stage 1710, ADR 0109): the DM's device puts the table's state
 * here, encrypted on the device with a key made from a code only the DM holds, and takes it back
 * on another device with the same code. The relay keeps the ciphertext under an id made from the
 * code by another hash: it can neither read a table nor find one without its code.
 *
 * - one file a table, `<id>.json`, replaced whole on each put (written aside, then renamed);
 * - a table not put again for `keepDays` is dropped; when `most` tables are kept, a new one is
 *   refused until old ones go;
 * - an address may put `perHour` times an hour.
 */
export const TABLE_ID = /^[0-9a-f]{32}$/;
/** The ciphertext of a large table: its state file is at most 5 MB, most are under 200 KB. */
export const MAX_TABLE_BODY = 2 * 1024 * 1024;

export interface TableLimits {
  readonly keepDays?: number;
  readonly most?: number;
  readonly perHour?: number;
}

/** What a put carries: `{ v: 1, iv, data }`, both base64url; nothing else is kept. */
export function readSealed(text: string): string | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  const b = body as { v?: unknown; iv?: unknown; data?: unknown } | null;
  const base64url = /^[A-Za-z0-9_-]+$/;
  if (
    !b ||
    b.v !== 1 ||
    typeof b.iv !== 'string' ||
    !base64url.test(b.iv) ||
    b.iv.length > 32 ||
    typeof b.data !== 'string' ||
    !base64url.test(b.data)
  )
    return null;
  return JSON.stringify({ v: 1, iv: b.iv, data: b.data });
}

export class TableStore {
  readonly #dir: string;
  readonly #keepMs: number;
  readonly #most: number;
  readonly #perHour: number;
  readonly #puts = new Map<string, number[]>();

  constructor(dir: string, limits: TableLimits = {}) {
    this.#dir = dir;
    this.#keepMs = (limits.keepDays ?? 180) * 24 * 60 * 60 * 1000;
    this.#most = limits.most ?? 2000;
    this.#perHour = limits.perHour ?? 30;
  }

  async ready(): Promise<void> {
    await mkdir(this.#dir, { recursive: true });
    await this.sweep();
  }

  /** Drops the tables nobody put again for the keeping time; answers how many are kept. */
  async sweep(now = Date.now()): Promise<number> {
    let kept = 0;
    for (const name of await readdir(this.#dir)) {
      const path = join(this.#dir, name);
      const info = await stat(path).catch(() => null);
      if (!info) continue;
      if (!name.endsWith('.json') || now - info.mtimeMs > this.#keepMs)
        await rm(path, { force: true });
      else kept += 1;
    }
    return kept;
  }

  async get(id: string): Promise<string | null> {
    if (!TABLE_ID.test(id)) return null;
    return readFile(join(this.#dir, `${id}.json`), 'utf8').catch(() => null);
  }

  /** Keeps a table; `busy` when the address put too often, `full` when no new one fits. */
  async put(
    id: string,
    sealed: string,
    address: string,
    now = Date.now(),
  ): Promise<'ok' | 'busy' | 'full'> {
    const recent = (this.#puts.get(address) ?? []).filter((at) => now - at < 60 * 60 * 1000);
    if (recent.length >= this.#perHour) return 'busy';
    this.#puts.set(address, [...recent, now]);
    const path = join(this.#dir, `${id}.json`);
    const known = await stat(path).catch(() => null);
    if (!known && (await readdir(this.#dir)).length >= this.#most) return 'full';
    const aside = `${path}.${String(process.pid)}.${String(now)}.tmp`;
    await writeFile(aside, sealed, 'utf8');
    await rename(aside, path);
    return 'ok';
  }
}
