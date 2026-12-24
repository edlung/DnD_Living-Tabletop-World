import type { Campaign } from '../data.ts';
import { lighthouseChapter } from './lighthouse-choices.ts';
import { bookOf } from '../groups.ts';
import { asCampaign } from '../story/bind.ts';
import { dropOwnBook, ownBook, ownBooks } from '../story/keep.ts';
import { shelfOfStory } from '../story/shelf.ts';
import { toldStory } from '../story/told.ts';
import { isStoryId } from '../story/types.ts';
import { forgetBook, keepBook, storedBook, storedBooks } from './device.ts';
import { PackError, readPack, type ReadPack } from './format.ts';
import { resolvePaths } from './paths.ts';
import { shelfOf, type ShelfEntry } from './shelf.ts';

/**
 * The table's library (offline Stage 1210, plan §8.2): the starter books shipped with the app
 * (`packs/index.json`, files under `packs/<id>/`) and the books the DM has added from `.ltwbook`
 * files (kept on this device, `device.ts`). A book added with a starter's id replaces it on this
 * device. Pictures of an added book are object URLs of its file's slices, made once per book.
 */
export interface ShelfBook extends ShelfEntry {
  /** Shipped with the app; added from a file on this device (and removable); written here (ADR 0124). */
  readonly source: 'app' | 'device' | 'own';
}

let startersLoading: Promise<readonly ShelfEntry[]> | null = null;
function starters(): Promise<readonly ShelfEntry[]> {
  startersLoading ??= fetch('packs/index.json')
    .then((answer) => (answer.ok ? (answer.json() as Promise<ShelfEntry[]>) : []))
    .catch(() => []);
  return startersLoading;
}

const opened = new Map<string, { pack: ReadPack; urls: Map<string, string> }>();

async function packOf(id: string): Promise<{ pack: ReadPack; urls: Map<string, string> } | null> {
  const known = opened.get(id);
  if (known) return known;
  const stored = await storedBook(id).catch(() => undefined);
  if (!stored) return null;
  const entry = { pack: await readPack(new Blob([stored.bytes])), urls: new Map<string, string>() };
  opened.set(id, entry);
  return entry;
}

function addressIn(entry: { pack: ReadPack; urls: Map<string, string> }, path: string): string {
  let url = entry.urls.get(path);
  if (!url) {
    const blob = entry.pack.file(path);
    url = blob ? URL.createObjectURL(blob) : '';
    entry.urls.set(path, url);
  }
  return url;
}

/** Every book on this table, starters first, each once (a device copy wins over a starter). */
export async function listBooks(): Promise<ShelfBook[]> {
  const [shipped, stored] = await Promise.all([starters(), storedBooks()]);
  const onDevice = new Map(stored.map((book) => [book.id, book]));
  const books: ShelfBook[] = [];
  for (const entry of shipped) {
    if (onDevice.has(entry.id)) continue;
    books.push({ ...resolvePaths(entry, (path) => `packs/${entry.id}/${path}`), source: 'app' });
  }
  for (const book of [...onDevice.values()].sort((a, b) => a.added - b.added)) {
    const pack = await packOf(book.id).catch(() => null);
    if (!pack) continue;
    books.push({ ...resolvePaths(book.shelf, (path) => addressIn(pack, path)), source: 'device' });
  }
  for (const own of ownBooks()) books.push({ ...shelfOfStory(own), source: 'own' });
  return books;
}

export async function bookIds(): Promise<string[]> {
  return (await listBooks()).map((book) => book.id);
}

const campaigns = new Map<string, Promise<Campaign>>();

/**
 * A shipped book this device cannot reach (offline Stage 1440): there is no network and the book
 * was not kept for play without one.
 */
export class BookAway extends Error {}

/** Fields a pack made before they existed may lack. */
const withDefaults = (book: Campaign): Campaign => ({
  ...book,
  chapters: book.id === 'lighthouse' ? book.chapters.map(lighthouseChapter) : book.chapters,
  ui: (book as { readonly ui?: Campaign['ui'] }).ui ?? {},
});

/**
 * Opens a book: its JSON with every picture path turned into an address this page can use. A
 * group's name (`<book>.<n>`, offline Stage 1600) opens the same book under that name.
 */
export function openBook(name: string): Promise<Campaign> {
  const id = bookOf(name);
  // A story of the master's own is read anew each time: it is written on while it is played.
  if (isStoryId(id)) {
    const own = ownBook(id);
    return own ? Promise.resolve({ ...asCampaign(own), id: name }) : toldStory(name, openBook);
  }
  if (id !== name) return openBook(id).then((book) => ({ ...book, id: name }));
  let loading = campaigns.get(id);
  if (!loading) {
    loading = (async () => {
      const pack = await packOf(id);
      if (pack) {
        const text = await pack.pack.file('book.json')?.text();
        if (!text) throw new PackError('В книге нет текста.');
        return withDefaults(
          resolvePaths(JSON.parse(text) as Campaign, (path) => addressIn(pack, path)),
        );
      }
      const answer = await fetch(`packs/${id}/book.json`).catch(() => {
        throw new BookAway(id);
      });
      if (!answer.ok) throw new Error(`book ${id}: ${String(answer.status)}`);
      return withDefaults(
        resolvePaths((await answer.json()) as Campaign, (path) => `packs/${id}/${path}`),
      );
    })();
    campaigns.set(id, loading);
    loading.catch(() => campaigns.delete(id));
  }
  return loading;
}

/** Adds a book from a `.ltwbook` file to this device; answers its shelf entry. */
export async function addBook(file: Blob): Promise<ShelfEntry> {
  const pack = await readPack(file);
  const text = await pack.file('book.json')?.text();
  let book: Campaign;
  try {
    book = JSON.parse(text ?? '') as Campaign;
  } catch {
    throw new PackError('Текст книги не читается.');
  }
  const shaped =
    book.id === pack.header.id &&
    typeof book.title === 'string' &&
    Array.isArray(book.chapters) &&
    Array.isArray(book.heroes) &&
    Array.isArray(book.people) &&
    typeof book.materials === 'object';
  if (!shaped) throw new PackError('Книга собрана не для этого приложения.');
  const shelf = shelfOf(book, pack.header.version);
  try {
    await keepBook({ id: book.id, shelf, bytes: await file.arrayBuffer(), added: Date.now() });
  } catch {
    throw new PackError(
      'Браузер не дал сохранить книгу на устройстве (приватное окно или нет места).',
    );
  }
  forgetOpened(book.id);
  return shelf;
}

/** Takes an added book off this device (a starter book stays in the app). */
export async function removeBook(id: string): Promise<void> {
  if (isStoryId(id)) {
    dropOwnBook(id);
    return;
  }
  await forgetBook(id);
  forgetOpened(id);
}

function forgetOpened(id: string): void {
  const entry = opened.get(id);
  if (entry) for (const url of entry.urls.values()) if (url) URL.revokeObjectURL(url);
  opened.delete(id);
  campaigns.delete(id);
}
