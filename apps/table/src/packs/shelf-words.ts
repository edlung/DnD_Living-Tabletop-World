import { plural } from '../words.ts';
import { FAMILIES, familyOf } from './families.ts';
import type { ShelfEntry } from './shelf.ts';

/**
 * What a master asks the shelf for in plain words («один вечер», «ужасы», «12 вечеров»; found
 * 2026-12-24 by one who chose a book for each of two groups): how long a book is, for how many, and
 * the everyday names of its mood. The books' own genres are written freely, so a few of them carry
 * the word people say.
 */
const SAID: readonly (readonly [RegExp, string])[] = [
  [/хоррор|мёртв|готич/i, 'ужасы страшная хоррор'],
  [/нуар|детектив|расслед|загадк|судебн/i, 'детектив расследование тайна'],
  [/комед|комич/i, 'смешная весёлая юмор комедия'],
  [/семейн|сказоч|уютн/i, 'детям детская сказка семейная добрая'],
  [/космич|научн|планетар|соларпанк/i, 'космос фантастика будущее'],
  [/романтич/i, 'любовь романтика'],
  [/вестерн/i, 'вестерн ковбои'],
  [/морск|архипелаг|остров/i, 'море корабль'],
];

/** The evenings a book takes, from its own words («8 сессий; …», «Один вечер, …»); null when unsaid. */
export function eveningsOf(duration: string): number | null {
  if (/^\s*один вечер/i.test(duration)) return 1;
  const n = Number(/^\s*(\d{1,2})\s+(?:сесси|вечер)/i.exec(duration)?.[1]);
  return n > 0 ? n : null;
}

/** «12 вечеров», «на один вечер». */
export function lengthWords(book: Pick<ShelfEntry, 'duration'>): string {
  const n = eveningsOf(book.duration);
  if (n === null) return '';
  return n === 1 ? 'один вечер' : `${String(n)} ${plural(n, 'вечер', 'вечера', 'вечеров')}`;
}

/**
 * How a book suits so many players: written for them, or for fewer, and then whoever is over sits down
 * with a hero of their own (ADR 0122); null for a table smaller than the book needs.
 */
export function suitsTable(sizes: readonly number[] = [], players: number): 'own' | 'book' | null {
  if (!sizes.length || sizes.includes(players)) return 'book';
  return players > Math.max(...sizes) && Math.max(...sizes) > 2 ? 'own' : null;
}

/** «3–4 игрока», «один игрок». */
export function tableWords(sizes: readonly number[] = []): string {
  const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
  if (!sizes.length) return '';
  if (least === most) return `${String(most)} ${plural(most, 'игрок', 'игрока', 'игроков')}`;
  return `${String(least)}–${String(most)} ${plural(most, 'игрок', 'игрока', 'игроков')}`;
}

/** Everything a search on the shelf looks through; for how many has a list of its own beside it. */
export function shelfWords(book: ShelfEntry): string {
  const genre = book.genre ?? '';
  const family = FAMILIES.find((x) => x.id === familyOf(genre))?.name ?? '';
  return [
    ...[book.title, genre, family, lengthWords(book), book.intent],
    ...SAID.filter(([test]) => test.test(genre)).map(([, words]) => words),
  ].join(' ');
}
