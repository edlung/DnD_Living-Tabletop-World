import { isPackPath } from './format.ts';

/**
 * A book's JSON names its pictures by their path inside the pack (`img/harbor.webp`,
 * `ui/dice-d20.webp`). Opening the book turns each such string into an address the page can use:
 * the starter book's served folder, or an object URL of the installed file's slice. Nothing else
 * in the book is touched, and a string that only looks like a path in running text stays text
 * (it must be the whole string).
 */
export function resolvePaths<T>(value: T, address: (path: string) => string): T {
  return walk(value, address) as T;
}

function walk(value: unknown, address: (path: string) => string): unknown {
  if (typeof value === 'string') {
    return value !== 'book.json' && isPackPath(value) ? address(value) : value;
  }
  if (Array.isArray(value)) return value.map((item) => walk(item, address));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        walk(item, address),
      ]),
    );
  }
  return value;
}

/** Every pack path a book's JSON names (the builder checks each is in the pack). */
export function pathsIn(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    if (value !== 'book.json' && isPackPath(value)) found.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) pathsIn(item, found);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value as Record<string, unknown>)) pathsIn(item, found);
  }
  return found;
}
