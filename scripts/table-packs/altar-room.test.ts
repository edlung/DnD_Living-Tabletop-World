import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { OVER, SQUARE, UNDER } from '../../apps/table/src/grimoire/tv/opening.ts';
import { libraryBooks } from './sources.ts';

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
const books = await libraryBooks(root);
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

/**
 * A find's painting is wider than the opening and fills it, so the arch hides its upper corners and
 * the carving a strip at each side. Where the words read aloud name something that stood there, the
 * find was painted anew from farther away (2026-12-29) and its manifest says what must stay in view:
 * `inView`, as shares of the picture (left, top, right, foot).
 */
interface Painted {
  readonly key: string;
  readonly inView?: readonly Hole[];
}
const named = books.flatMap((book) => {
  const file = `${root}${book.dir}/assets/finds/manifest.json`;
  const { finds } = JSON.parse(readFileSync(file, 'utf8')) as { finds: Painted[] };
  const altar = all.find(({ id }) => id === book.id);
  const kept = finds.flatMap(({ key, inView }) => (inView ? [{ key, inView }] : []));
  return altar && kept.length ? [{ id: book.id, altar, kept }] : [];
});

describe('what the words name of a find', () => {
  it('is written down for the finds painted anew', () => {
    expect(named.flatMap(({ kept }) => kept).length).toBeGreaterThanOrEqual(76);
  });

  it.each(named)('$id', async ({ altar: { file, hole }, kept }) => {
    const { data, info } = await sharp(file)
      .ensureAlpha()
      .extractChannel(3)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const [left, top, right, foot] = hole;
    // The panel of `tv/altar.ts`, in the units of the altarpiece: 15 wide and 10 high.
    const wide = (right - left) * 15 + 0.36;
    const high = (foot - top) * 10 + OVER;
    const seen = wide / high / 1.5;
    const hidden = (u: number, v: number): boolean => {
      const s = (u - (1 - seen) / 2) / seen;
      if (s < 0 || s > 1) return true;
      const x = ((left + right) / 2 + ((s - 0.5) * wide) / 15) * info.width;
      const y = (foot + (UNDER - (1 - v) * high) / 10) * info.height;
      return (data[Math.round(y) * info.width + Math.round(x)] ?? 255) > SOLID;
    };
    const lost = kept.filter(({ inView }) =>
      inView.some(([l, t, r, b]) =>
        Array.from({ length: 13 }, (_, i) => i / 12).some(
          (d) =>
            hidden(l + d * (r - l), t) ||
            hidden(l + d * (r - l), b) ||
            hidden(l, t + d * (b - t)) ||
            hidden(r, t + d * (b - t)),
        ),
      ),
    );
    expect(lost.map(({ key }) => key)).toEqual([]);
  });
});
