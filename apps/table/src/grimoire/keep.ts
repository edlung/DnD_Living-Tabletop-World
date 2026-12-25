import type { Campaign } from '../data.ts';
import { bookOf } from '../groups.ts';
import {
  canKeepBooks,
  hasPendingBook,
  isKept,
  keepBookOffline,
  keptFromTheStart,
} from '../packs/keep-books.ts';
import type { ShelfBook } from '../packs/library.ts';
import type { OwnBook } from '../story/types.ts';

/**
 * A book without a network (ADR 0118). The page, what every book uses and the starter book come with
 * the offline worker (`scripts/table-packs/offline-worker.ts`); a book's own dress is kept together
 * with the book. The pictures lie in a cache of their own that no worker clears; the list of them,
 * with a mark of what is in each, comes with the build.
 */
const CACHE = 'ltw-grimoire';
const LIST = 'grimoire/files.json';
const MARKS = 'grimoire/marks';
type Marks = Record<string, string>;
type Files = Readonly<Record<string, Readonly<Marks>>>;

let list: Promise<Files | null> | null = null;
/** The build's list; null on the development server and without a network at the first open. */
function files(): Promise<Files | null> {
  list ??= (async () => {
    if (!canKeepBooks()) return null;
    try {
      const cache = await caches.open(CACHE);
      const answer = await fetch(LIST, { cache: 'no-cache' }).catch(() => null);
      const json = answer?.ok && answer.headers.get('content-type')?.includes('json');
      if (answer && json) await cache.put(LIST, answer.clone());
      const kept = json ? answer : await cache.match(LIST);
      return kept ? ((await kept.json()) as Files) : null;
    } catch {
      return null;
    }
  })();
  return list;
}

async function marks(cache: Cache): Promise<Marks> {
  const kept = await cache.match(MARKS);
  return kept ? ((await kept.json()) as Marks) : {};
}

/** One at a time: two downloads would each write the marks over the other's. */
let queue: Promise<unknown> = Promise.resolve();
function keep(wanted: Readonly<Marks>, known: ReadonlySet<string> | null): Promise<boolean> {
  const done = queue.then(async () => {
    const cache = await caches.open(CACHE);
    const has = await marks(cache);
    const missing = Object.keys(wanted).filter((path) => has[path] !== wanted[path]);
    for (let i = 0; i < missing.length; i += 8) {
      const some = missing.slice(i, i + 8);
      await cache.addAll(some.map((path) => new Request(path, { cache: 'reload' })));
      for (const path of some) has[path] = wanted[path] ?? '';
      await cache.put(MARKS, new Response(JSON.stringify(has)));
    }
    // What an older build left behind goes once the new one is whole.
    const old = known ? Object.keys(has).filter((path) => !known.has(path)) : [];
    for (const path of old) {
      await cache.delete(path);
      Reflect.deleteProperty(has, path);
    }
    if (old.length) await cache.put(MARKS, new Response(JSON.stringify(has)));
    return true;
  });
  queue = done.catch(() => undefined);
  return done.catch(() => false);
}

/** The dress of the books that are kept already, fresh after a new build; what no book wears goes. */
export async function keepDresses(): Promise<void> {
  const found = await files();
  if (!found || !navigator.onLine) return;
  await keep({}, new Set(Object.values(found).flatMap((book) => Object.keys(book))));
  // A book kept once is kept in its newest dress.
  const has = await marks(await caches.open(CACHE));
  for (const dress of Object.values(found))
    if (Object.keys(dress).some((path) => has[path])) await keep(dress, null);
}

/** The starter book's dress came with the page: the worker answers for it. */
const withThePage = async (id: string): Promise<boolean> =>
  (await keptFromTheStart()).has(bookOf(id));

async function keepDress(id: string): Promise<boolean> {
  const dress = (await files())?.[bookOf(id)];
  return !dress || (await withThePage(id)) || keep(dress, null);
}

async function dressKept(id: string): Promise<boolean> {
  const dress = (await files())?.[bookOf(id)];
  if (!dress || (await withThePage(id))) return true;
  const has = await marks(await caches.open(CACHE));
  return Object.entries(dress).every(([path, mark]) => has[path] === mark);
}

/** Whether the book opens here without a network, whole and in its own dress. */
export const keptHere = async (book: ShelfBook): Promise<boolean> =>
  book.source !== 'app' || ((await isKept(book.id, book.version)) && (await dressKept(book.id)));

/**
 * The faces of the table's own heroes (ADR 0122) come from other books of the shelf, which nobody has
 * kept for them: their pictures are kept by themselves, so an evening without a network shows them.
 */
export async function keepFaces(campaign: Campaign): Promise<void> {
  if (!canKeepBooks() || !navigator.onLine) return;
  const wanted = campaign.heroes
    .filter((hero) => hero.own && hero.own.face.book !== bookOf(campaign.id))
    .flatMap((hero) => [hero.img?.src, hero.img?.thumb, hero.mini?.src])
    // From another book, or painted for this very player (ADR 0126).
    .filter((src): src is string => /^(?:packs|studio)\//.test(src ?? ''));
  if (!wanted.length) return;
  try {
    const cache = await caches.open('ltw-own-faces');
    for (const src of wanted) if (!(await caches.match(src))) await cache.add(src);
  } catch {
    // The next opening with a network tries again.
  }
}

/**
 * What a story of the master's own (ADR 0124) took from the library lies in many books: its pictures are
 * kept one by one, with the dress it wears, so its evening needs no network either.
 */
export async function keepStory(own: OwnBook): Promise<void> {
  if (!canKeepBooks() || !navigator.onLine) return;
  const wanted = new Set(
    [...JSON.stringify(own).matchAll(/"(packs\/[^"]+)"/g)].map((found) => found[1] ?? ''),
  );
  try {
    const cache = await caches.open('ltw-own-faces');
    for (const src of wanted) if (src && !(await caches.match(src))) await cache.add(src);
    await keepDress(own.binding.book);
  } catch {
    // The next opening with a network tries again.
  }
}

export const keepable = (book: ShelfBook): boolean => book.source === 'app' && canKeepBooks();

/**
 * Whether a book was left half kept: its download was cut short, or it ended and the page was closed
 * before the dress followed (found 2026-12-24 by a journey that failed once in a whole run).
 */
export const halfKept = async (book: ShelfBook): Promise<boolean> =>
  hasPendingBook(book.id) ||
  (book.source === 'app' && (await isKept(book.id, book.version)) && !(await dressKept(book.id)));

/** Keeps the whole book; `progress` hears a share from 0 to 1. */
export async function keepBook(
  book: ShelfBook,
  progress?: (share: number) => void,
): Promise<boolean> {
  try {
    await keepBookOffline(book.id, book.version, (done, all) => progress?.((done / all) * 0.96));
    return await keepDress(book.id);
  } catch {
    return false;
  }
}

/** A book opened with a network is kept for the evening without one (offline Stage 1440). */
export function keepOpenedBook(book: ShelfBook): void {
  if (keepable(book) && navigator.onLine) void keepBook(book);
}
