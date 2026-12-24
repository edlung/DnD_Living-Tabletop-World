import type { Fighter } from '../../link.ts';

/**
 * A party that stands one behind another is a pile of heads for whoever looks from the sofa. Those with
 * somebody right before or behind them step aside within their squares, one row to the left, the next
 * to the right, so that every figure is seen past the shoulder of the one in front. A whole row steps
 * the same way: neighbours side by side stay as far from each other as they were.
 */
const ASIDE = 0.25;

/** How far each fighter stands from the middle of the square, in squares; nobody else is named. */
export function ranks(fighters: readonly Pick<Fighter, 'id' | 'x' | 'y'>[]): Map<string, number> {
  const taken = new Set(fighters.map((f) => `${String(f.x)}:${String(f.y)}`));
  const out = new Map<string, number>();
  for (const { id, x, y } of fighters)
    if ([y - 1, y + 1].some((row) => taken.has(`${String(x)}:${String(row)}`)))
      out.set(id, y % 2 === 0 ? -ASIDE : ASIDE);
  return out;
}
