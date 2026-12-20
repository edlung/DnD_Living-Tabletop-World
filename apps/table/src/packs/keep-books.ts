/**
 * Keeping a library book for play without a network, in a browser (offline Stage 1330). The web
 * version's first open keeps only its starter books; the DM keeps any other book with one press:
 * the page puts every file the book lists (`packs/<id>/files.json`) into the `ltw-table-books`
 * cache, which the service worker answers from and no new build deletes. A marker with the book's
 * version tells a kept book from an older copy, which is dropped. In LTW DM the app carries every
 * book and none of this is needed.
 */
import { cachedBook, downloadBook } from './book-cache.ts';

export function canKeepBooks(): boolean {
  return /^https?:$/.test(location.protocol) && 'caches' in window && 'serviceWorker' in navigator;
}

let firstOpen: Promise<ReadonlySet<string>> | null = null;
/** The books the first open keeps already (`packs/precache.json`). */
export function keptFromTheStart(): Promise<ReadonlySet<string>> {
  firstOpen ??= fetch('packs/precache.json')
    .then((answer) => (answer.ok ? (answer.json() as Promise<string[]>) : []))
    .then((ids) => new Set(ids))
    .catch(() => new Set<string>());
  return firstOpen;
}

/** Whether the device has a complete copy at this version. */
export async function isKept(id: string, version: string): Promise<boolean> {
  return canKeepBooks() && ((await keptFromTheStart()).has(id) || cachedBook(id, version));
}

type Progress = (done: number, total: number) => void;
const downloads = new Map<
  string,
  { version: string; listeners: Set<Progress>; done: Promise<void> }
>();
// A device's unfinished downloads do not belong in an exported table state.
const pendingKey = (id: string) => `ltw-book-download:${id}`;

export function hasPendingBook(id: string): boolean {
  if (downloads.has(id)) return true;
  try {
    return localStorage.getItem(pendingKey(id)) !== null;
  } catch {
    return false;
  }
}

/** Automatic and manual keeps share the same transfer. A new document resumes the missing files. */
export function keepBookOffline(id: string, version: string, progress?: Progress): Promise<void> {
  const active = downloads.get(id);
  if (active?.version === version) {
    if (progress) active.listeners.add(progress);
    return active.done;
  }
  const listeners = new Set<Progress>(progress ? [progress] : []);
  const key = pendingKey(id);
  try {
    localStorage.setItem(key, version);
  } catch {
    // Storage is optional for keeping a book in the current document.
  }
  const done = (async () => {
    if (active) await active.done.catch(() => undefined);
    if (!(await keptFromTheStart()).has(id)) {
      await downloadBook(id, version, (n, total) => {
        for (const tell of listeners) tell(n, total);
      });
    }
    try {
      if (localStorage.getItem(key) === version) localStorage.removeItem(key);
    } catch {
      // The cache already holds the complete copy.
    }
  })().finally(() => {
    if (downloads.get(id)?.listeners === listeners) downloads.delete(id);
  });
  downloads.set(id, { version, listeners, done });
  return done;
}

export function keepOpened(id: string, version: string): void {
  if (canKeepBooks() && navigator.onLine) {
    void keepBookOffline(id, version).catch(() => undefined);
  }
}
