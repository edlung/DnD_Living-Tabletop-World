import type { Person, Place } from '../data.ts';
import {
  LONG,
  MOST_LINES,
  MOST_NIGHTS,
  MOST_SCENES,
  SHORT,
  type Line,
  type LineKind,
  type Night,
  type OwnBook,
  type Scene,
} from './types.ts';

/** Every change a pen makes in a story (ADR 0124): a story goes in, a new one comes out. */
type Book = OwnBook;

const taken = (book: Book, prefix: string): [string, Book] => [
  `${prefix}-${String(book.next)}`,
  { ...book, next: book.next + 1 },
];
const mapNight = (book: Book, key: string, change: (night: Night) => Night): Book => ({
  ...book,
  nights: book.nights.map((night) => (night.key === key ? change(night) : night)),
});
const mapScene = (book: Book, key: string, change: (scene: Scene) => Scene): Book => ({
  ...book,
  nights: book.nights.map((night) =>
    night.scenes.some((scene) => scene.key === key)
      ? { ...night, scenes: night.scenes.map((s) => (s.key === key ? change(s) : s)) }
      : night,
  ),
});
export const mapLine = (book: Book, key: string, change: (line: Line) => Line): Book => ({
  ...book,
  nights: book.nights.map((night) => ({
    ...night,
    scenes: night.scenes.map((scene) =>
      scene.lines.some((line) => line.key === key)
        ? { ...scene, lines: scene.lines.map((line) => (line.key === key ? change(line) : line)) }
        : scene,
    ),
  })),
});

export const sceneOf = (book: Book, key: string): Scene | undefined =>
  book.nights.flatMap((night) => night.scenes).find((scene) => scene.key === key);
export const lineOf = (book: Book, key: string): Line | undefined =>
  book.nights
    .flatMap((night) => night.scenes)
    .flatMap((scene) => scene.lines)
    .find((line) => line.key === key);
export const nightOf = (book: Book, scene: string): Night | undefined =>
  book.nights.find((night) => night.scenes.some((x) => x.key === scene));

const blank = (key: string, place: string): Scene => ({
  ...{ key, title: '', place, aloud: '', lines: [], end: '' },
});

/** A new evening at the end of the story, with one empty scene in it. */
export function addNight(book: Book): [string, Book] | null {
  if (book.nights.length >= MOST_NIGHTS) return null;
  const [key, one] = taken(book, 'n');
  const [scene, two] = taken(one, 's');
  const place = book.nights.at(-1)?.scenes.at(-1)?.place ?? '';
  const night: Night = {
    ...{ key, title: '', place: '', aloud: '', goal: '', note: '', end: '' },
    scenes: [blank(scene, place)],
  };
  return [key, { ...two, nights: [...two.nights, night] }];
}

/** The story keeps one evening at least. */
export const dropNight = (book: Book, key: string): Book =>
  book.nights.length > 1 ? { ...book, nights: book.nights.filter((x) => x.key !== key) } : book;

/** A new scene after another one; at the evening's beginning when `after` is null. */
export function addScene(book: Book, night: string, after: string | null): [string, Book] | null {
  const at = book.nights.find((x) => x.key === night);
  if (!at || at.scenes.length >= MOST_SCENES) return null;
  const [key, next] = taken(book, 's');
  const i = after === null ? 0 : at.scenes.findIndex((x) => x.key === after) + 1;
  const before = at.scenes[i - 1] ?? at.scenes[0];
  const scenes = [...at.scenes];
  scenes.splice(i, 0, blank(key, before?.place ?? at.place));
  return [key, mapNight(next, night, (x) => ({ ...x, scenes }))];
}
/** An evening keeps one scene at least. */
export function dropScene(book: Book, key: string): Book {
  const night = nightOf(book, key);
  if (!night || night.scenes.length < 2) return book;
  return mapNight(book, night.key, (x) => ({
    ...x,
    scenes: x.scenes.filter((scene) => scene.key !== key),
  }));
}

function moved<T extends { readonly key: string }>(
  list: readonly T[],
  key: string,
  by: number,
): readonly T[] {
  const from = list.findIndex((x) => x.key === key);
  const to = from + by;
  const one = list[from];
  if (!one || to < 0 || to >= list.length) return list;
  const next = list.filter((x) => x.key !== key);
  next.splice(to, 0, one);
  return next;
}
export function moveScene(book: Book, key: string, by: number): Book {
  const night = nightOf(book, key);
  return night
    ? mapNight(book, night.key, (x) => ({ ...x, scenes: moved(x.scenes, key, by) }))
    : book;
}

const EMPTY: Readonly<Record<LineKind, Omit<Line, 'key' | 'kind'>>> = {
  do: { text: '' },
  say: { text: '' },
  roll: { text: '', trial: { kind: 'skill', of: 'perception', dc: 12 } },
  find: { text: '' },
  letter: { text: '' },
  fight: { text: '', war: { field: null, foes: [], strength: 'ordinary' } },
};
/** What happens next in a scene: after the line `after`, or last. */
export function addLine(
  book: Book,
  scene: string,
  kind: LineKind,
  after: string | null = null,
): [string, Book] | null {
  const at = sceneOf(book, scene);
  if (!at || at.lines.length >= MOST_LINES) return null;
  const [key, next] = taken(book, kind);
  const i = after === null ? at.lines.length : at.lines.findIndex((x) => x.key === after) + 1;
  const lines = [...at.lines];
  lines.splice(i || at.lines.length, 0, { key, kind, ...EMPTY[kind] });
  return [key, mapScene(next, scene, (x) => ({ ...x, lines }))];
}
const inScene = (book: Book, line: string): string =>
  book.nights
    .flatMap((night) => night.scenes)
    .find((scene) => scene.lines.some((x) => x.key === line))?.key ?? '';
export const dropLine = (book: Book, key: string): Book =>
  mapScene(book, inScene(book, key), (scene) => ({
    ...scene,
    lines: scene.lines.filter((line) => line.key !== key),
  }));
export const moveLine = (book: Book, key: string, by: number): Book =>
  mapScene(book, inScene(book, key), (scene) => ({ ...scene, lines: moved(scene.lines, key, by) }));

// ---- Words ----
const CUT: Readonly<Record<string, number>> = { title: SHORT, name: SHORT };
const cut = (field: string, text: string): string =>
  (field in CUT ? text.replace(/\s+/g, ' ') : text.replace(/\r/g, '')).slice(0, CUT[field] ?? LONG);
type Of = 'book' | 'night' | 'scene' | 'line' | 'place' | 'person';
const FIELDS: Readonly<Record<Of, readonly string[]>> = {
  book: ['title', 'pitch'],
  night: ['title', 'aloud', 'goal', 'note', 'end', 'place'],
  scene: ['title', 'aloud', 'end', 'place'],
  line: ['text', 'more', 'other', 'name', 'person'],
  place: ['name', 'description'],
  person: ['name', 'look', 'voice', 'want', 'secret'],
};

/** What was written into a field: `scene:s-4:aloud`. The story as it was, when there is no such one. */
export function write(book: Book, address: string, words: string): Book {
  const [of = '', key = '', field = ''] = address.split(':');
  if (!(of in FIELDS) || !FIELDS[of as Of].includes(field)) return book;
  const set = { [field]: cut(field, words) };
  const named = <T extends { readonly key: string }>(list: readonly T[]): readonly T[] =>
    list.map((one) => (one.key === key ? { ...one, ...set } : one));
  switch (of as Of) {
    case 'book':
      return { ...book, ...set };
    case 'night':
      return mapNight(book, key, (night) => ({ ...night, ...set }));
    case 'scene':
      return mapScene(book, key, (scene) => ({ ...scene, ...set }));
    case 'line':
      return mapLine(book, key, (line) => ({ ...line, ...set }));
    case 'place':
      return { ...book, places: named(book.places) };
    default:
      return { ...book, people: named(book.people) };
  }
}
/** What stands in a field now. */
export function wordsAt(book: Book, address: string): string {
  const [of = '', key = '', field = ''] = address.split(':');
  const one =
    of === 'book'
      ? book
      : of === 'night'
        ? book.nights.find((x) => x.key === key)
        : of === 'scene'
          ? sceneOf(book, key)
          : of === 'line'
            ? lineOf(book, key)
            : (of === 'place' ? book.places : book.people).find((x) => x.key === key);
  const value = (one as Readonly<Record<string, unknown>> | undefined)?.[field];
  return typeof value === 'string' ? value : '';
}

// ---- What is taken from the library ----
/** A place taken into the story; the same picture is taken once. */
export function takePlace(book: Book, place: Omit<Place, 'key'>): [string, Book] {
  const known = book.places.find((x) => x.img?.src === place.img?.src);
  if (known) return [known.key, book];
  const [key, next] = taken(book, 'p');
  return [key, { ...next, places: [...next.places, { ...place, key }] }];
}
export function takePerson(book: Book, person: Omit<Person, 'key'>): [string, Book] {
  const known = book.people.find((x) => x.img?.src === person.img?.src);
  if (known) return [known.key, book];
  const [key, next] = taken(book, 'f');
  return [key, { ...next, people: [...next.people, { ...person, key }] }];
}
/** The scenes a place or a person stands in: what is used is not thrown away unseen. */
export const usedIn = (book: Book, key: string): readonly Scene[] =>
  book.nights
    .flatMap((night) => night.scenes)
    .filter((scene) => scene.place === key || scene.lines.some((line) => line.person === key));

/** Taken out of the story, and out of every scene it stood in. */
export const dropPlace = (book: Book, key: string): Book => ({
  ...book,
  places: book.places.filter((x) => x.key !== key),
  nights: book.nights.map((night) => ({
    ...night,
    place: night.place === key ? '' : night.place,
    scenes: night.scenes.map((s) => (s.place === key ? { ...s, place: '' } : s)),
  })),
});
export const dropPerson = (book: Book, key: string): Book => ({
  ...book,
  people: book.people.filter((x) => x.key !== key),
  nights: book.nights.map((night) => ({
    ...night,
    scenes: night.scenes.map((scene) => ({
      ...scene,
      // What they said stays, without a face: the words are the master's work.
      lines: scene.lines.flatMap((line): Line[] =>
        line.person !== key
          ? [line]
          : line.text.trim()
            ? [
                {
                  key: line.key,
                  kind: 'do',
                  text: [line.text, line.more].filter(Boolean).join('\n'),
                },
              ]
            : [],
      ),
    })),
  })),
});
