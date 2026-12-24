import {
  dropLine,
  dropNight,
  dropPerson,
  dropPlace,
  dropScene,
  lineOf,
  mapLine,
  nightOf,
  sceneOf,
} from './edit.ts';
import { MOST_GONE, type Gone, type GoneLine, type OwnBook } from './types.ts';

/**
 * What was taken out of a story lies in «Убранное» (ADR 0124) and comes back to its place: behind the one it
 * stood behind, wherever that is now. Whatever was written since stays as it is.
 */
export type What = Gone['what'];

const behind = (list: readonly { readonly key: string }[], key: string): string =>
  list[list.findIndex((x) => x.key === key) - 1]?.key ?? '';
const lineOut = (book: OwnBook, key: string): GoneLine | null => {
  const scene = book.nights
    .flatMap((night) => night.scenes)
    .find((x) => x.lines.some((line) => line.key === key));
  const line = lineOf(book, key);
  return scene && line ? { in: scene.key, after: behind(scene.lines, key), line } : null;
};

function record(book: OwnBook, what: What, key: string): Gone | null {
  switch (what) {
    case 'line': {
      const out = lineOut(book, key);
      const name = out?.line.name?.trim() || out?.line.text.trim() || 'пустая строка';
      return out ? { what, key, name, lines: [out] } : null;
    }
    case 'scene': {
      const night = nightOf(book, key);
      const scene = sceneOf(book, key);
      return night && scene
        ? {
            ...{ what, key, scene, in: night.key },
            name: scene.title,
            after: behind(night.scenes, key),
          }
        : null;
    }
    case 'night': {
      const night = book.nights.find((x) => x.key === key);
      return night
        ? { what, key, night, name: night.title, after: behind(book.nights, key) }
        : null;
    }
    case 'person': {
      const person = book.people.find((x) => x.key === key);
      const lines = book.nights
        .flatMap((night) => night.scenes)
        .flatMap((scene) => scene.lines.filter((line) => line.person === key))
        .flatMap((line) => lineOut(book, line.key) ?? []);
      return person
        ? { what, key, person, lines, name: person.name, after: behind(book.people, key) }
        : null;
    }
    case 'place': {
      const place = book.places.find((x) => x.key === key);
      const held = [
        ...book.nights.filter((x) => x.place === key),
        ...book.nights.flatMap((x) => x.scenes).filter((x) => x.place === key),
      ].map((x) => x.key);
      return place
        ? { what, key, place, held, name: place.name, after: behind(book.places, key) }
        : null;
    }
  }
}
const OUT = {
  ...{ line: dropLine, scene: dropScene, night: dropNight },
  ...{ person: dropPerson, place: dropPlace },
} as const;

/** The story without it; the same story when it cannot be taken out (the last scene of an evening). */
export function takeOut(book: OwnBook, what: What, key: string): OwnBook {
  const one = record(book, what, key);
  const next = one ? OUT[what](book, key) : book;
  return one && next !== book
    ? { ...next, gone: [one, ...(book.gone ?? [])].slice(0, MOST_GONE) }
    : book;
}

/** Laid back into a list: behind the one it stood behind, else at the beginning. */
function put<T extends { readonly key: string }>(
  list: readonly T[],
  one: T,
  after: string | undefined,
): readonly T[] {
  if (list.some((x) => x.key === one.key)) return list;
  const next = [...list];
  next.splice(after ? list.findIndex((x) => x.key === after) + 1 || list.length : 0, 0, one);
  return next;
}
const lineBack = (book: OwnBook, { in: scene, after, line }: GoneLine): OwnBook =>
  // Words whose face was taken out stayed in the scene as an event: they are given the face again.
  lineOf(book, line.key)
    ? mapLine(book, line.key, () => line)
    : {
        ...book,
        nights: book.nights.map((night) => ({
          ...night,
          scenes: night.scenes.map((x) =>
            x.key === scene ? { ...x, lines: put(x.lines, line, after) } : x,
          ),
        })),
      };

export function putBack(book: OwnBook, key: string): OwnBook {
  const one = book.gone?.find((x) => x.key === key);
  if (!one) return book;
  const { scene, night, person, place, after } = one;
  const held = one.held ?? [];
  let next: OwnBook = { ...book, gone: (book.gone ?? []).filter((x) => x !== one) };
  if (night) next = { ...next, nights: put(next.nights, night, after) };
  if (scene) {
    // The evening it was of may be gone too: then it comes into the last one.
    const home = next.nights.find((x) => x.key === one.in) ?? next.nights.at(-1);
    next = {
      ...next,
      nights: next.nights.map((x) =>
        x.key === home?.key ? { ...x, scenes: put(x.scenes, scene, after) } : x,
      ),
    };
  }
  if (person) next = { ...next, people: put(next.people, person, after) };
  if (place)
    next = {
      ...next,
      places: put(next.places, place, after),
      nights: next.nights.map((x) => ({
        ...x,
        place: !x.place && held.includes(x.key) ? place.key : x.place,
        scenes: x.scenes.map((s) =>
          !s.place && held.includes(s.key) ? { ...s, place: place.key } : s,
        ),
      })),
    };
  return (one.lines ?? []).reduce(lineBack, next);
}
