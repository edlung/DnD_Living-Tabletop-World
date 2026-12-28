import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { SQUARE } from '../../apps/table/src/grimoire/tv/opening.ts';

/**
 * A thing of the story stands whole under the arch of its book's altarpiece (ADR 0129). Every
 * altarpiece is painted for its own campaign and its arch is a little other: the square a thing
 * stands in is laid into each, and no point of its edge may lie behind the carving.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const pictures = `${root}apps/table/public/grimoire`;
type Hole = readonly [number, number, number, number];
const measured = JSON.parse(
  readFileSync(`${root}apps/table/src/grimoire/looks/holes.json`, 'utf8'),
) as Record<string, { trip?: readonly [Hole, Hole, Hole] }>;
/** The gothic altarpiece is measured in `look.ts`, which needs a page to be read. */
const GOTHIC: Hole = [0.2618, 0.2717, 0.7382, 0.7992];
const altars = readdirSync(`${pictures}/books`).flatMap((id) => {
  const file = `${pictures}/books/${id}/trip.webp`;
  const hole = measured[id]?.trip?.[1];
  return existsSync(file) && hole ? [{ id, file, hole }] : [];
});
const all = [{ id: 'thorn-abbey', file: `${pictures}/art/trip.webp`, hole: GOTHIC }, ...altars];
/** Paint thinner than this is the soft edge of the carving. */
const SOLID = 60;
const STEPS = 80;

describe('the room under the arch', () => {
  it('is looked at in the altarpiece of every book', () => {
    expect(all).toHaveLength(55);
  });

  it.each(all)('$id', async ({ file, hole }) => {
    const { data, info } = await sharp(file)
      .ensureAlpha()
      .extractChannel(3)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const [left, top, right, foot] = hole;
    const high = (foot - top) * info.height;
    const side = SQUARE.high * high;
    const x0 = ((left + right) / 2) * info.width - side / 2;
    const y1 = foot * info.height - SQUARE.foot * high;
    const carved = (x: number, y: number): boolean =>
      (data[Math.round(y) * info.width + Math.round(x)] ?? 255) > SOLID;
    const hidden = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * side).filter(
      (d) =>
        carved(x0 + d, y1 - side) ||
        carved(x0 + d, y1) ||
        carved(x0, y1 - d) ||
        carved(x0 + side, y1 - d),
    );
    expect(hidden).toEqual([]);
  });
});
