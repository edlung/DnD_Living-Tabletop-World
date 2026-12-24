import { readOwnBook } from './read.ts';
import { PackError } from '../packs/format.ts';
import { STATE_KIND } from '../packs/state-file.ts';
import { keepOwnBook, ownBooks } from './keep.ts';
import { newId } from './make.ts';
import type { OwnBook } from './types.ts';

/**
 * A story in a file (ADR 0124), for another master or another shelf: the words, and what was taken from the
 * library by its addresses. What a table did with it stays at that table (its own save carries that).
 */
export const STORY_KIND = 'ltw-own-book';
/** What was taken out is the author's own business: it does not travel. */
const finished = (book: OwnBook): object => ({ ...book, gone: undefined });
export const storyFile = (book: OwnBook): string =>
  JSON.stringify({ kind: STORY_KIND, version: 1, book: finished(book) });

/** «Мост через Полночь.json»: a name a file can have. */
export const fileName = (book: OwnBook): string =>
  `${
    book.title
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'История'
  }.json`;

export function readStoryFile(text: string): OwnBook | null {
  if (text.length > 4_000_000) return null;
  try {
    const file = JSON.parse(text) as { kind?: unknown; book?: unknown } | null;
    return file?.kind === STORY_KIND ? readOwnBook(file.book) : null;
  } catch {
    return null;
  }
}

/** Puts it on the shelf. One that stands there already stays as it is, and this one stands beside it. */
export function addStory(book: OwnBook): { readonly book: OwnBook; readonly had: boolean } | null {
  const all = ownBooks();
  const bare = (one: OwnBook) =>
    JSON.stringify({ ...finished(one), changed: 0, id: '', title: '' });
  const same = all.find((x) => x.id === book.id);
  if (same && bare(same) === bare(book)) return { book: same, had: true };
  const next = same
    ? { ...book, id: newId(), title: `${book.title}, из файла`.slice(0, 80), made: Date.now() }
    : book;
  return keepOwnBook(next) ? { book: next, had: false } : null;
}

/** A chosen file, when it is a story and not a pack; null for whatever is not words at all. */
export async function addStoryFile(file: Blob): Promise<ReturnType<typeof addStory>> {
  const begins = await file.slice(0, 1).text();
  if (begins !== '{') return null;
  const text = await file.text();
  const book = readStoryFile(text);
  if (!book)
    throw new PackError(
      text.includes(STATE_KIND)
        ? 'В этом файле не история, а сохранённая игра. Её возвращают в разделе «Сохранить игру».'
        : 'В этом файле нет истории.',
    );
  const added = addStory(book);
  if (!added) throw new PackError('Браузеру не хватило места, история не встала на полку.');
  return added;
}
