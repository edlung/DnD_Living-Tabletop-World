import { bookOf } from '../groups.ts';
import { STATE_PREFIX, store } from '../html.ts';
import { readOwnBook } from './read.ts';
import { isStoryId, type OwnBook } from './types.ts';
import { wears } from './worn.ts';

/**
 * Where the master's own stories lie: this device, beside everything else the table keeps, so the state
 * file, the copies and the table under a code carry them (`ownbook:<id>`). The table's windows of one
 * device hear of every change.
 */
const PART = 'ownbook:';
const HEARD = 'ltw-own-book';
const read = new Map<string, { readonly text: string; readonly book: OwnBook | null }>();

function kept(id: string): string | null {
  try {
    return localStorage.getItem(STATE_PREFIX + PART + id);
  } catch {
    return null;
  }
}
export function ownBook(id: string): OwnBook | null {
  const of = bookOf(id);
  if (!isStoryId(of)) return null;
  const text = kept(of);
  if (text === null) return null;
  const known = read.get(of);
  if (known?.text === text) return known.book;
  let book: OwnBook | null = null;
  try {
    book = readOwnBook(JSON.parse(text));
  } catch {
    // Not a story: the shelf goes on without it.
  }
  if (book?.id !== of) book = null;
  read.set(of, { text, book });
  if (book) wears(of, book.binding.book);
  return book;
}

/** Every story on this device, the oldest first. */
export function ownBooks(): OwnBook[] {
  const found: OwnBook[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key?.startsWith(STATE_PREFIX + PART)) continue;
      const book = ownBook(key.slice((STATE_PREFIX + PART).length));
      if (book) found.push(book);
    }
  } catch {
    // A private window keeps nothing.
  }
  return found.sort((a, b) => a.made - b.made);
}

const tell = (id: string): void => {
  window.dispatchEvent(new CustomEvent(HEARD, { detail: id }));
};

/** False when the browser had no room for it: what was written must not be thought kept. */
export function keepOwnBook(book: OwnBook, now = Date.now()): boolean {
  const next = { ...book, changed: Math.max(now, book.changed + 1) };
  store.set(PART + book.id, next);
  const there = store.get<{ changed?: unknown } | null>(PART + book.id, null);
  if (there?.changed !== next.changed) return false;
  tell(book.id);
  return true;
}

/** Takes a story off the shelf with all its tables kept of it. */
export function dropOwnBook(id: string): void {
  const of = bookOf(id);
  if (!isStoryId(of)) return;
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) {
      if (!key?.startsWith(STATE_PREFIX)) continue;
      const parts = key.slice(STATE_PREFIX.length).split(':');
      if (parts.some((part) => bookOf(part) === of)) localStorage.removeItem(key);
    }
  } catch {
    // Nothing was kept either.
  }
  read.delete(of);
  tell(of);
}

/** Hears that a story was written on: in this window, or in another one of this device. */
export function onOwnBook(id: string, hear: (elsewhere: boolean) => void): () => void {
  const of = bookOf(id);
  const here = (event: Event) => {
    if ((event as CustomEvent<string>).detail === of) hear(false);
  };
  const there = (event: StorageEvent) => {
    if (event.key === STATE_PREFIX + PART + of && event.newValue !== null) hear(true);
  };
  window.addEventListener(HEARD, here);
  window.addEventListener('storage', there);
  return () => {
    window.removeEventListener(HEARD, here);
    window.removeEventListener('storage', there);
  };
}
