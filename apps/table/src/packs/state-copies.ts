import { STATE_PREFIX } from '../html.ts';
import { saveState, type StateFile } from './state-file.ts';

/**
 * Copies of the table's state the device takes by itself (offline Stage 1540): before each evening
 * begins, before a state file takes the state's place, before a copy is brought back. The newest
 * `MAX` are kept in the browser's IndexedDB (database `ltw-table-copies`), beside the state and
 * not inside it, so a copy never carries copies. They undo a mistake — a wrong file loaded, a
 * fight begun anew, an evening erased. They do not outlive the site's data: a browser that clears
 * the state clears them too, and only the state file saves from that.
 */
export type CopyReason = 'evening' | 'load' | 'restore' | 'group';

export interface StateCopy {
  /** When it was taken; the copy's key. */
  readonly at: number;
  readonly reason: CopyReason;
  readonly state: StateFile;
}

export const MAX = 5;
const NAME = 'ltw-table-copies';
const STORE = 'copies';

type Storage = Pick<globalThis.Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;

/** What changes at every press and says nothing of the table: when it last changed, was saved. */
const meta = (key: string): boolean => key.startsWith(`${STATE_PREFIX}meta:`);

/** Whether two states hold the same table. */
export function sameTable(a: StateFile, b: StateFile): boolean {
  const keys = (file: StateFile) =>
    Object.keys(file.entries)
      .filter((key) => !meta(key))
      .sort();
  const [ka, kb] = [keys(a), keys(b)];
  return (
    ka.length === kb.length &&
    ka.every((key, i) => key === kb[i] && a.entries[key] === b.entries[key])
  );
}

/** The copies to drop once a new one is in: all but the newest `max`. */
export function stale(times: readonly number[], max = MAX): number[] {
  return [...times].sort((a, b) => b - a).slice(max);
}

/** The state put back as it was: what the table holds now and the copy does not is taken away. */
export function replaceState(storage: Storage, file: StateFile): number {
  const now: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key?.startsWith(STATE_PREFIX)) now.push(key);
  }
  for (const key of now) if (!(key in file.entries)) storage.removeItem(key);
  let count = 0;
  for (const [key, value] of Object.entries(file.entries)) {
    if (!key.startsWith(STATE_PREFIX) || typeof value !== 'string') continue;
    storage.setItem(key, value);
    count += 1;
  }
  return count;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'at' });
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('IndexedDB did not open'));
    };
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  act: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = act(tx.objectStore(STORE));
      tx.oncomplete = () => {
        resolve(request.result);
      };
      tx.onerror = () => {
        reject(tx.error ?? new Error('IndexedDB transaction failed'));
      };
      tx.onabort = () => {
        reject(tx.error ?? new Error('IndexedDB transaction aborted (storage full?)'));
      };
    });
  } finally {
    db.close();
  }
}

/** The copies on this device, the newest first; none where the browser refuses IndexedDB. */
export const stateCopies = (): Promise<StateCopy[]> =>
  run('readonly', (store) => store.getAll() as IDBRequest<StateCopy[]>)
    .then((copies) => copies.sort((a, b) => b.at - a.at))
    .catch(() => []);

/**
 * Takes a copy of the state as it is now; false when nothing was taken — the table is as the
 * newest copy has it, holds nothing yet, or the browser refuses.
 */
export async function takeCopy(
  reason: CopyReason,
  storage: Storage = localStorage,
  now = Date.now(),
): Promise<boolean> {
  try {
    const state = saveState(storage, new Date(now));
    if (Object.keys(state.entries).every(meta)) return false;
    const kept = await stateCopies();
    if (kept[0] && sameTable(kept[0].state, state)) return false;
    await run('readwrite', (store) => store.put({ at: now, reason, state } satisfies StateCopy));
    for (const at of stale([now, ...kept.map((copy) => copy.at)]))
      await run('readwrite', (store) => store.delete(at));
    return true;
  } catch {
    return false;
  }
}

/** Brings a copy back, taking a copy of the present first; the entries written, or null. */
export async function bringBack(
  at: number,
  storage: Storage = localStorage,
): Promise<number | null> {
  const copy = (await stateCopies()).find((kept) => kept.at === at);
  if (!copy) return null;
  await takeCopy('restore', storage);
  return replaceState(storage, copy.state);
}
