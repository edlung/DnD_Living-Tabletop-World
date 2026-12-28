/**
 * The room under the arch. The middle opening of every altarpiece is wider than it is high and rounded
 * at its top, each a little otherwise; a square this high, a little over the foot of the opening, is
 * clear of the carving in all of them (`scripts/table-packs/altar-room.test.ts` lays it into each).
 */
export const SQUARE = { foot: 0.03, high: 0.83 } as const;

/** How far a panel reaches behind the carving under the opening, and under and over it together. */
export const UNDER = 0.12;
export const OVER = 0.3;

/** Where a whole picture stands in the panel behind an opening `high` units high: shares of the panel. */
export function roomIn(high: number): readonly [number, number] {
  const low = (UNDER + SQUARE.foot * high) / (high + OVER);
  return [low, low + (SQUARE.high * high) / (high + OVER)];
}
