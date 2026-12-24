import { listBooks, openBook, type ShelfBook } from '../../packs/library.ts';
import { familyOf } from '../../packs/families.ts';
import { askedFor, meant, stemsIn } from '../../story/alike.ts';
import {
  NOTHING,
  pickingsOf,
  together,
  wordsOf,
  type FieldPick,
  type FoePick,
  type PersonPick,
  type Pickings,
  type PlacePick,
} from '../../story/pickings.ts';
import type { OwnBook } from '../../story/types.ts';
import type { Wanted } from './state.ts';

/** What the library lends to a story, asked for once a page (`story/pickings.ts`). */
export type Lent = PlacePick | PersonPick | FieldPick | FoePick;
let all: Pickings | null = null;
let books: readonly ShelfBook[] = [];
let asking: Promise<void> | null = null;
let failed = false;

export const lent = (): Pickings | null => all;
export const lendingFailed = (): boolean => failed;
export const titleOf = (book: string): string => books.find((x) => x.id === book)?.title ?? '';

/** A shelf laid out without the list: a few books are opened for it. */
const MOST_OPENED = 4;
async function fromBooks(): Promise<Pickings> {
  const some = books.filter((book) => book.source === 'app').slice(0, MOST_OPENED);
  const opened = await Promise.all(some.map((book) => openBook(book.id).catch(() => null)));
  return together(opened.flatMap((book) => (book ? [pickingsOf(book)] : [])));
}
export function askLibrary(drawn: () => void): void {
  if (all) return;
  asking ??= (async () => {
    failed = false;
    books = (await listBooks()).filter((book) => book.source !== 'own');
    const answer = await fetch('packs/pickings.json').catch(() => null);
    const json = answer?.ok && answer.headers.get('content-type')?.includes('json');
    const got = json ? ((await answer.json()) as Pickings) : await fromBooks();
    if (got.places.length) all = got;
    else failed = true;
  })()
    .catch(() => {
      failed = true;
    })
    .finally(() => {
      asking = null;
    });
  void asking.then(drawn);
}

const LISTS: Readonly<Record<Wanted, keyof Pickings>> = {
  place: 'places',
  person: 'people',
  field: 'fields',
  foe: 'foes',
};
/**
 * What fits, the likeliest first: the campaign whose binding the story wears, then those of its spirit, then the
 * others. A word looks through names, descriptions and the books' titles.
 */
export function choose(own: OwnBook, what: Wanted, words: string): readonly Lent[] {
  const list: readonly Lent[] = (all ?? NOTHING)[LISTS[what]];
  const family = familyOf(own.binding.genre);
  const near = new Map(
    books.map((book) => [
      book.id,
      book.id === own.binding.book ? 0 : familyOf(book.genre ?? '') === family ? 1 : 2,
    ]),
  );
  const asked = askedFor(words);
  /** Called so; called by another word for it; told of so; told of by another word; or of a book called so. */
  const rank = (one: Lent): number => {
    if (!asked.length) return 0;
    const { name, all: told } = wordsOf(one);
    if (meant(name, asked, false)) return 0;
    if (meant(name, asked)) return 1;
    if (meant(told, asked, false)) return 2;
    if (meant(told, asked)) return 3;
    return meant(stemsIn(titleOf(one.book)), asked, false) ? 4 : 9;
  };
  return list
    .map((one, i) => ({ one, i, rank: rank(one), near: near.get(one.book) ?? 2 }))
    .filter((x) => x.rank < 9)
    .sort((a, b) => a.rank - b.rank || a.near - b.near || a.i - b.i)
    .map(({ one }) => one);
}

/** Whether anything is called so or told of so itself; else what is shown only comes near. */
export function exact(what: Wanted, words: string): boolean {
  const asked = askedFor(words);
  return ((all ?? NOTHING)[LISTS[what]] as readonly Lent[]).some((one) => {
    const { name, all: told } = wordsOf(one);
    return meant(name, asked) || meant(told, asked, false);
  });
}

/** What a campaign says of one of its places, for a master who wants its words to begin with. */
export const saidOf = (src: string | undefined): PlacePick | undefined =>
  src === undefined ? undefined : all?.places.find((place) => place.img?.src === src);
