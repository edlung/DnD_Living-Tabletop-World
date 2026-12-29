import { createHash } from 'node:crypto';

/** A picture of a pack: its path inside the pack and what the file holds. */
export interface Drawn {
  readonly path: string;
  readonly bytes: Uint8Array;
}

/**
 * The version of a book's pack: its text, then every picture in the pack's own order (`files.json`). The
 * pictures count too: one painted anew under its old name reaches the copies kept for play without a
 * network, and a story of the master's own that borrowed it goes on showing it.
 *
 * The builder names a pack by it, and `tests/table-library/books.spec.ts` holds the published books to it.
 */
export function packVersion(text: Uint8Array, drawn: Iterable<Drawn>): string {
  const mark = createHash('sha256').update(text);
  for (const file of drawn) mark.update(file.path).update(file.bytes);
  return mark.digest('hex').slice(0, 12);
}
