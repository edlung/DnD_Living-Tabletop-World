import type { Campaign, Picture } from './data.ts';
import { bookOf } from './groups.ts';
import { ageOf, familyOf } from './packs/families.ts';
import { listBooks, openBook, type ShelfBook } from './packs/library.ts';
import { wornBy } from './story/worn.ts';
import { meetStudio } from './studio/link.ts';
import { facePicture, figurePicture, studioId } from './studio/sheets.ts';

/**
 * The face of a hero of the table's own is one painted for the library already (ADR 0122): a hero of any
 * book on the shelf, with a figure for the table; or one painted for this very player, whose book is
 * called `studio` (ADR 0126). A face is named by its book and its hero; its pictures are looked up
 * once a page (`meetFaces`), then answered at once (`drawnFace`).
 */
export interface FaceRef {
  readonly book: string;
  readonly hero: string;
}
export interface Drawn {
  readonly img: Picture | null;
  readonly mini: Picture | null;
}

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const faceName = ({ book, hero }: FaceRef): string => `${book}/${hero}`;
export function faceRef(value: unknown): FaceRef | null {
  if (typeof value === 'string') {
    const [book, hero, more] = value.split('/');
    return more === undefined ? faceRef({ book, hero }) : null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const { book, hero } = value as Record<string, unknown>;
  return typeof book === 'string' && typeof hero === 'string' && ID.test(book) && ID.test(hero)
    ? { book, hero }
    : null;
}

/** The shelf as it was last looked over: whom to choose a face from. */
let shelf: readonly ShelfBook[] = [];
export const booksHere = (): readonly ShelfBook[] => shelf;
const drawn = new Map<string, Drawn>();
export const drawnFace = (ref: FaceRef): Drawn | null => drawn.get(faceName(ref)) ?? null;

/** Beside a hero's picture in a pack lies the figure (`img/mini-<hero>.webp`, all 400 of the library). */
export const figureBeside = (img: Picture): Picture | null =>
  /^packs\/.*\/[^/]+\.webp$/.test(img.src) ? { src: img.src.replace(/([^/]+)$/, 'mini-$1') } : null;

async function draw(ref: FaceRef, books: readonly ShelfBook[]): Promise<void> {
  // Painted for one player (ADR 0126): the pictures lie at the studio, or were kept with the evening.
  const painted = studioId(ref);
  if (painted) {
    const sheet = await meetStudio(painted);
    if (sheet)
      drawn.set(faceName(ref), {
        img: facePicture(painted),
        mini: sheet.figure ? figurePicture(painted) : null,
      });
    return;
  }
  const book = books.find((x) => x.id === ref.book);
  if (!book) return;
  const img = book.heroes.find((x) => x.key === ref.hero)?.img ?? null;
  const mini = img ? figureBeside(img) : null;
  if (mini) {
    drawn.set(faceName(ref), { img, mini });
    return;
  }
  // A book added from a file has no addresses to guess, and the shelf knows no people of a story.
  const opened = await openBook(book.id).catch(() => null);
  const found = [...(opened?.heroes ?? []), ...(opened?.people ?? [])].find(
    (x) => x.key === ref.hero,
  );
  if (found) drawn.set(faceName(ref), { img: found.img, mini: found.mini });
}

/** Looks the faces up; one that no book on this shelf has stays without a picture. */
export async function meetFaces(refs: readonly FaceRef[]): Promise<void> {
  const books = await listBooks();
  shelf = books;
  // A figure that was still being painted is asked for again.
  const unknown = refs.filter(
    (ref) => !drawn.has(faceName(ref)) || (studioId(ref) && !drawn.get(faceName(ref))?.mini),
  );
  if (!unknown.length) return;
  await Promise.all(unknown.map((ref) => draw(ref, books)));
}

const PLENTY = 24;

/** A face to choose: whose it is, and what is known of them. */
export interface Face {
  readonly ref: FaceRef;
  readonly name: string;
  /** The book the face comes from. */
  readonly title: string;
  readonly src: string;
  readonly gender?: 'm' | 'f';
  /** The class its hero has there: the first guess for whoever takes the face. */
  readonly trade?: string;
}

/**
 * The faces for a table of this book, the likeliest first: those of books in the same spirit, then the
 * book's own heroes, whom somebody may still play, then the rest; none from a book for older players than this one. On a shelf of few books
 * the people of the story lend theirs.
 */
export function facesFor(campaign: Pick<Campaign, 'id' | 'title' | 'people'>): readonly Face[] {
  const book = bookOf(campaign.id);
  const mine = shelf.find((x) => x.id === book);
  // A portrait from a book for twelve-year-olds frightens nobody of eight.
  const age = Math.max(12, ageOf(mine?.audience) ?? 99);
  // A story of the master's own is of the spirit of the campaign whose binding it wears.
  const family = familyOf(shelf.find((x) => x.id === wornBy(book))?.genre ?? '');
  const near = (x: ShelfBook): number =>
    x.id === book ? 1 : familyOf(x.genre ?? '') === family ? 0 : 2;
  const heroes = shelf
    // A story of the master's own has its heroes from another book of this very shelf (ADR 0124).
    .filter((x) => x.source !== 'own')
    .filter((x) => x.id === book || (ageOf(x.audience) ?? 99) <= age)
    .map((x, i) => ({ x, i }))
    .sort((a, b) => near(a.x) - near(b.x) || a.i - b.i)
    .flatMap(({ x }) =>
      x.heroes.flatMap((hero) =>
        hero.img
          ? [
              {
                ...{ ref: { book: x.id, hero: hero.key }, name: hero.name, title: x.title },
                src: hero.img.thumb ?? hero.img.src,
                ...(hero.gender ? { gender: hero.gender } : {}),
                ...(hero.trade ? { trade: hero.trade } : {}),
              },
            ]
          : [],
      ),
    );
  if (heroes.length >= PLENTY) return heroes;
  const people = campaign.people.flatMap((x) =>
    x.img && x.mini
      ? [
          {
            ...{ ref: { book, hero: x.key }, name: x.name, title: campaign.title },
            src: x.img.thumb ?? x.img.src,
          },
        ]
      : [],
  );
  return [...heroes, ...people];
}
