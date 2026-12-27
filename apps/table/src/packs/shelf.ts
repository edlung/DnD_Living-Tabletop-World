import type { Picture } from '../data.ts';
import { fitOf, type Fit } from './fit.ts';

/**
 * What the shelf shows of a book without opening it: its name, binding and cover, a line about it,
 * its heroes. Made from the book's JSON by the builder (for the starter books' index) and by the
 * app when a book is added from a file, so both shelves read the same.
 */
export interface ShelfEntry {
  readonly id: string;
  readonly title: string;
  readonly version: string;
  readonly accent: string;
  readonly lettering: string;
  readonly cover: Picture | null;
  readonly materials: Readonly<Record<string, string>>;
  readonly intent: string;
  readonly duration: string;
  /** The campaign's genre, for the library's filter (offline Stage 1330); '' in older packs. */
  readonly genre?: string;
  /** The age the book is written for, as «12+» (offline Stage 1450); '' in older packs. */
  readonly audience?: string;
  /** How many players the book is for (offline Stage 1300): a book for one has one among them (ADR 0115). */
  readonly sizes?: readonly number[];
  /** Whom the book suits (ADR 0128); absent in older packs and in a story of the master's own. */
  readonly fit?: Fit;
  /** `gender` and `trade` (the class) since ADR 0122: whom to choose a face from. */
  readonly heroes: readonly {
    key: string;
    name: string;
    img: Picture | null;
    gender?: 'm' | 'f';
    trade?: string;
  }[];
}

export interface BookLike {
  readonly id: string;
  readonly title: string;
  readonly accent: string;
  readonly lettering: string;
  readonly cover: Picture | null;
  readonly materials: Readonly<Record<string, string>>;
  readonly brief?: { readonly intent?: unknown; readonly duration?: unknown } | null;
  readonly genre?: string;
  readonly audience?: string;
  readonly solo?: boolean;
  readonly fit?: unknown;
  readonly parties?: readonly { readonly size: number }[];
  readonly heroes: readonly {
    key: string;
    name: string;
    img: Picture | null;
    gender?: 'm' | 'f';
    sheet?: { readonly classes?: readonly { readonly classId: string }[] };
  }[];
}

/** The tables a book is for: the party of two in a book for one is the player and the companion. */
const sizesOf = (book: BookLike): number[] => {
  const sizes = (book.parties ?? []).map((party) => party.size);
  return book.solo ? sizes.filter((size) => size !== 2) : sizes;
};

export function shelfOf(book: BookLike, version: string): ShelfEntry {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const fit = fitOf(book.fit);
  return {
    id: book.id,
    title: book.title,
    version,
    accent: book.accent,
    lettering: book.lettering,
    cover: book.cover,
    materials: book.materials,
    intent: text(book.brief?.intent),
    duration: text(book.brief?.duration),
    genre: text(book.genre),
    audience: text(book.audience),
    sizes: sizesOf(book),
    ...(fit ? { fit } : {}),
    heroes: book.heroes.map((hero) => {
      const trade = hero.sheet?.classes?.[0]?.classId;
      return {
        ...{ key: hero.key, name: hero.name, img: hero.img },
        ...(hero.gender ? { gender: hero.gender } : {}),
        ...(trade ? { trade } : {}),
      };
    }),
  };
}
