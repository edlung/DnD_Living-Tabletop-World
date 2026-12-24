import { store } from '../../html.ts';

/** How large the book's letters are: a master reads from a chair, from a stand, across a table. */
const KEY = 'grimoire:letters';
export const LETTERS: readonly (readonly [number, string])[] = [
  [1, 'обычные'],
  [1.14, 'крупнее'],
  [1.3, 'самые крупные'],
];
export function letters(): number {
  const kept = store.get<unknown>(KEY, 1);
  return LETTERS.find(([size]) => size === kept)?.[0] ?? 1;
}
export const setLetters = (size: number): void => {
  store.set(KEY, LETTERS.find(([x]) => x === size)?.[0] ?? 1);
};
