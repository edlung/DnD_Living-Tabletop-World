import type { Foe } from '../data.ts';
import { freeCellNear } from './rules.ts';

interface Cell {
  readonly x: number;
  readonly y: number;
}
export interface Stand {
  readonly entity: string;
  readonly side: 'party' | 'hostile' | 'neutral';
  readonly position: Cell;
}

const bare = (name: string): string => name.replace(/\s+\d+$/, '');
/** «Водонос 2» of a fight is a «Водонос». */
export const kindName = bare;

/** So many of each kind, one by one; several of a kind are told apart by a number. */
export function oneByOne(kinds: readonly (Foe & { readonly count: number })[]): Foe[] {
  return kinds.flatMap(({ count, ...foe }) =>
    Array.from({ length: count }, (_, i) => ({
      ...foe,
      key: i ? `${foe.key}#${String(i + 1)}` : foe.key,
      name: count > 1 ? `${foe.name} ${String(i + 1)}` : foe.name,
    })),
  );
}

/**
 * Where those who were not written into a board stand on it (ADR 0121): on the posts of the creatures it was
 * painted for, the others beside them, never on a square somebody has.
 */
export function stationed(
  foes: readonly Pick<Foe, 'key'>[],
  posts: readonly Cell[],
  party: readonly Cell[],
  [w, h]: readonly [number, number],
): Stand[] {
  const taken: Cell[] = [...party];
  return foes.map((foe, i) => {
    const post = posts[i % Math.max(1, posts.length)] ?? { x: w - 3, y: Math.floor(h / 2) };
    const position = freeCellNear(post, w, h, taken);
    taken.push(position);
    return { entity: foe.key, side: 'hostile' as const, position };
  });
}

/** Near the foot of the board what is written of a figure goes over its head: there is no room below. */
export const standsLow = (y: number): boolean => y > 2 / 3;
