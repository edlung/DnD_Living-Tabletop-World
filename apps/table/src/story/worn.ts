import { bookOf } from '../groups.ts';

/**
 * Whose binding a book wears. A campaign of the library wears its own; a story of the master's own (ADR
 * 0124) wears that of the campaign it was given: letters, wax, altarpiece, cover, table top.
 */
const worn = new Map<string, string>();
export const wornBy = (id: string): string => worn.get(bookOf(id)) ?? bookOf(id);
/** Told whenever a story is read; true when it wears another binding than before. */
export function wears(id: string, book: string): boolean {
  if (worn.get(bookOf(id)) === book) return false;
  worn.set(bookOf(id), book);
  return true;
}
