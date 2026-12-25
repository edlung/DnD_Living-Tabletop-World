/**
 * What the studio reads of a book (ADR 0126 §3). A pack holds the whole truth of a campaign, so there are two
 * readings of it and nothing between them: `openPart`, what the table may know on its first
 * evening, for everything a player will read; `wholeBook`, for what only the master will.
 */
interface Person {
  readonly key: string;
  readonly name: string;
  readonly look?: string;
  readonly public?: string;
  readonly want?: string;
  readonly voice?: string;
  readonly knows?: readonly string[];
  readonly boundary?: string;
  readonly secret?: string;
}
interface Place {
  readonly key: string;
  readonly name: string;
  readonly description?: string;
}
interface Page {
  readonly key: string;
  readonly title: string;
  readonly readAloud?: string;
  readonly text?: string;
  readonly place?: string;
  readonly choices?: readonly string[];
  readonly people?: readonly { readonly person: string }[];
}
interface Chapter {
  readonly number: number;
  readonly title: string;
  readonly place?: string;
  readonly goal?: string;
  readonly readAloud?: string;
  readonly people?: readonly string[];
  readonly pages: readonly Page[];
}
interface Path {
  readonly title: string;
  readonly skill: string;
  readonly deed: string;
  readonly effect: string;
}
interface Hero {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly img: { readonly src: string } | null;
  readonly mini: { readonly src: string } | null;
}
export interface Book {
  readonly id: string;
  readonly title: string;
  readonly genre?: string;
  readonly audience?: string;
  readonly brief?: Readonly<Record<string, unknown>>;
  readonly world?: { readonly worldName?: string; readonly opening?: string };
  readonly places: Readonly<Record<string, Place>> | readonly Place[];
  readonly people: readonly Person[];
  readonly heroes: readonly Hero[];
  readonly chapters: readonly Chapter[];
  readonly growth?: {
    readonly heroes: Readonly<
      Record<string, { readonly beginning: string; readonly paths: readonly Path[] }>
    >;
  } | null;
}

export const BOOK_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** A book, or one of its groups of players (`<book>.<n>`, ADR 0098). */
export const TABLE_ID = /^([a-z0-9][a-z0-9-]{0,63})(?:\.[1-9]\d?)?$/;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const placesOf = (book: Book): readonly Place[] =>
  Array.isArray(book.places) ? (book.places as readonly Place[]) : Object.values(book.places);
/** The youngest player the book is for; an unknown age counts as the youngest. */
export const ageOf = (book: Pick<Book, 'audience'>): number =>
  Number(/\d+/.exec(book.audience ?? '')?.[0] ?? 8);

/** Whom or what a hero can be tied to: somebody or some place the table meets at once. */
export interface Tie {
  readonly key: string;
  readonly kind: 'person' | 'place';
  readonly name: string;
  readonly known: string;
}
const EARLY = 2;
const MOST_TIES = 9;

const sentences = (value: string, n: number): string =>
  (value.match(/[^.!?…]+[.!?…]+/g) ?? [value]).slice(0, n).join('').trim();

export function tiesOf(book: Book): readonly Tie[] {
  const early = book.chapters.slice(0, EARLY);
  const met = new Set(early.flatMap((c) => [...(c.people ?? [])]));
  const seen = new Set(early.flatMap((c) => [c.place, ...c.pages.map((p) => p.place)]));
  const people = book.people
    .filter((x) => met.has(x.key))
    .map((x): Tie => ({
      ...{ key: x.key, kind: 'person', name: x.name },
      known: [text(x.look), text(x.public)].filter(Boolean).join(' '),
    }));
  const places = placesOf(book)
    .filter((x) => seen.has(x.key))
    .map((x): Tie => ({
      ...{ key: x.key, kind: 'place', name: x.name },
      known: sentences(text(x.description), 2),
    }));
  return [...people.slice(0, 6), ...places].slice(0, MOST_TIES);
}

/** The book as the table may know it before the first evening. No secret is ever read here. */
export function openPart(book: Book): string {
  const [first] = book.chapters;
  return [
    `Книга: «${book.title}». Жанр: ${text(book.genre) || 'приключение'}. Возраст: ${text(book.audience) || '8+'}.`,
    `О чём (с обложки): ${text(book.brief?.['intent'])}`,
    `Тон: ${text(book.brief?.['tone'])}`,
    `Мир: ${text(book.world?.worldName)}. ${text(book.world?.opening)}`,
    first ? `С чего начинается первый вечер (читают вслух): ${text(first.readAloud)}` : '',
    'Кого и что стол встретит в первые вечера:',
    ...tiesOf(book).map((tie) => `- [${tie.key}] ${tie.name}: ${tie.known}`),
  ]
    .filter(Boolean)
    .join('\n');
}

/** How the book speaks of its own heroes: the voice of a hero's description. */
export const voices = (book: Book): readonly string[] =>
  book.heroes.slice(0, 3).map((hero) => `${hero.name}. ${text(hero.description)}`);

export interface Scene {
  readonly key: string;
  /** How far into the book it stands, from 0 to 1. */
  readonly share: number;
}
export function scenesOf(book: Book): readonly Scene[] {
  const keys = book.chapters.flatMap((c) => c.pages.map((p) => p.key));
  return keys.map((key, i) => ({ key, share: (i + 1) / keys.length }));
}

/** The whole truth, for what only the master reads. */
export function wholeBook(book: Book): string {
  const places = new Map(placesOf(book).map((x) => [x.key, x.name]));
  const names = new Map(book.people.map((x) => [x.key, x.name]));
  const shares = new Map(scenesOf(book).map((x) => [x.key, x.share]));
  const list = (value: unknown): string =>
    Array.isArray(value) ? value.map(text).filter(Boolean).join('; ') : text(value);
  const people = book.people.map((x) =>
    [
      `- [${x.key}] ${x.name}. ${text(x.look)} ${text(x.public)}`,
      x.want ? `Хочет: ${x.want}` : '',
      x.voice ? `Говорит: ${x.voice}` : '',
      x.knows?.length ? `Знает: ${list(x.knows)}` : '',
      x.secret ? `Тайна: ${x.secret}` : '',
      x.boundary ? `Граница: ${x.boundary}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
  const chapters = book.chapters.map((c) =>
    [
      `\n## Вечер ${String(c.number)}. «${c.title}». Цель: ${text(c.goal)}`,
      ...c.pages.map((p) =>
        [
          `\n### Сцена [${p.key}] «${p.title}», ${String(Math.round((shares.get(p.key) ?? 0) * 100))}% книги. Место: ${places.get(p.place ?? '') ?? ''}. Здесь: ${(p.people ?? []).map((x) => names.get(x.person) ?? '').join(', ') || 'никого из людей книги'}.`,
          text(p.text),
          p.choices?.length ? `Выбор стола: ${list(p.choices)}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      ),
    ].join('\n'),
  );
  return [
    openPart(book),
    `Замысел для мастера: ${text(book.brief?.['setting'])}`,
    `Есть в книге: ${list(book.brief?.['include'])}. Нет в книге: ${list(book.brief?.['exclude'])}.`,
    '\n# Люди книги',
    ...people,
    '\n# Вечера',
    ...chapters,
  ].join('\n');
}

/** The paths the book's own heroes have: what is taken, and how such a path sounds. */
export function writtenPaths(book: Book): {
  readonly titles: readonly string[];
  readonly sample: string;
} {
  const heroes = Object.values(book.growth?.heroes ?? {});
  const titles = heroes.flatMap((x) => x.paths.flatMap((p) => [p.title, p.skill]));
  const [first] = heroes;
  return { titles, sample: first ? JSON.stringify(first, null, 1) : '' };
}

/** Books and their pictures, read from the site's packs and remembered for a while. */
export class Books {
  readonly #base: string;
  readonly #fetch: typeof fetch;
  readonly #now: () => number;
  readonly #kept = new Map<string, { at: number; book: Promise<Book> }>();
  constructor(base: string, get: typeof fetch = fetch, now: () => number = Date.now) {
    this.#base = base.replace(/\/+$/, '');
    this.#fetch = get;
    this.#now = now;
  }

  async #get(path: string, most: number): Promise<Uint8Array | null> {
    const answer = await this.#fetch(`${this.#base}/${path}`, {
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });
    if (answer.status === 404) {
      await answer.body?.cancel();
      return null;
    }
    if (!answer.ok) throw new Error(`books: ${path}: ${String(answer.status)}`);
    const bytes = new Uint8Array(await answer.arrayBuffer());
    if (bytes.byteLength > most) throw new Error(`books: ${path} is too large`);
    return bytes;
  }

  /** The book, or null when the library has none by this name. */
  async open(id: string): Promise<Book | null> {
    if (!BOOK_ID.test(id)) return null;
    const kept = this.#kept.get(id);
    if (kept && this.#now() - kept.at < 10 * 60_000) return kept.book;
    const bytes = await this.#get(`${id}/book.json`, 8 * 1024 * 1024);
    if (!bytes) return null;
    let book: Book;
    try {
      book = JSON.parse(new TextDecoder().decode(bytes)) as Book;
    } catch {
      // A page of the site in place of a book: the static server answers so for what it has not.
      return null;
    }
    if (book.id !== id || !Array.isArray(book.chapters)) return null;
    if (this.#kept.size >= 8) this.#kept.delete([...this.#kept.keys()][0] ?? '');
    this.#kept.set(id, { at: this.#now(), book: Promise.resolve(book) });
    return book;
  }

  /** A picture of the book by its path in the pack. */
  async picture(id: string, src: string): Promise<Uint8Array | null> {
    if (!BOOK_ID.test(id) || !/^img\/[a-z0-9.-]+\.webp$/.test(src)) return null;
    return this.#get(`${id}/${src}`, 4 * 1024 * 1024).catch(() => null);
  }
}
