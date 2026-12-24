import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { DRESSES } from '../../apps/table/src/grimoire/looks/dresses.ts';

const table = fileURLToPath(new URL('../../apps/table/', import.meta.url));
const books = `${table}public/grimoire/books/`;
const holes = JSON.parse(readFileSync(`${table}src/grimoire/looks/holes.json`, 'utf8')) as Record<
  string,
  { trip?: unknown[]; arch?: unknown[] } | undefined
>;
const PIECES = [
  ...['trip', 'arch', 'cover', 'table', 'corner', 'camp', 'folio'],
  ...[0, 1, 2, 3, 4, 5].map((i) => `t-${String(i)}`),
];

describe('the pictures of the dresses', () => {
  it('are all there for every campaign, with the openings of its frames measured', () => {
    const missing = Object.keys(DRESSES).flatMap((id) => {
      return [
        ...PIECES.filter((name) => !existsSync(`${books}${id}/${name}.webp`)),
        ...(holes[id]?.trip?.length === 3 ? [] : ['openings of the altarpiece']),
        ...(holes[id]?.arch?.length === 4 ? [] : ['opening of the arch']),
      ].map((name) => `${id}: ${name}`);
    });
    expect(missing).toEqual([]);
  });
});
