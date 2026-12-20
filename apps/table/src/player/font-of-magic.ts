import type { Sheet } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { markUse, usesLeft, type Kept } from './hero-state.ts';

/**
 * The Sorcerer's Font of Magic on the card (offline Stage 1690, ADR 0108): a slot turned into
 * Sorcery Points — as many as its circle — and points turned into a slot by the class's table
 * (SRD 5.2.1: 1st 2 points at level 2, 2nd 3 at 3, 3rd 5 at 5, 4th 6 at 7, 5th 7 at 9). The card
 * keeps both as marks: a slot made from points is a spent slot given back, so a hero never has
 * more slots than the sheet's.
 */
export const FONT = 'font-of-magic';
const COST: readonly (readonly [circle: number, points: number, from: number])[] = [
  [1, 2, 2],
  [2, 3, 3],
  [3, 5, 5],
  [4, 6, 7],
  [5, 7, 9],
];

const sorcererLevel = (sheet: Sheet): number =>
  sheet.classes.find((c) => c.classId === 'sorcerer')?.level ?? 0;
const spent = (kept: Kept, circle: number): number => kept.slots[circle - 1] ?? 0;
const slotsOf = (sheet: Sheet, circle: number): number => sheet.spellSlots.max[circle - 1] ?? 0;
/** The spent slots with no gaps up to `circle`: a kept list holds only the circles marked. */
const whole = (kept: Kept, circle: number): number[] =>
  Array.from({ length: Math.max(kept.slots.length, circle) }, (_v, i) => kept.slots[i] ?? 0);

/** A slot of `circle` spent for its points; null when there is no slot left or no point to gain. */
export function slotToPoints(sheet: Sheet, kept: Kept, circle: number): Kept | null {
  const at = sorcererLevel(sheet);
  const used = kept.uses?.[FONT] ?? 0;
  if (at < 2 || spent(kept, circle) >= slotsOf(sheet, circle) || used === 0) return null;
  const slots = whole(kept, circle);
  slots[circle - 1] = spent(kept, circle) + 1;
  return markUse({ ...kept, slots }, FONT, Math.max(0, used - circle));
}

/** Points spent for a slot of `circle`; null when the level, the points or a spent slot lack. */
export function pointsToSlot(sheet: Sheet, kept: Kept, circle: number): Kept | null {
  const at = sorcererLevel(sheet);
  const cost = COST.find(([c]) => c === circle);
  if (!cost || at < cost[2] || spent(kept, circle) === 0) return null;
  if (usesLeft(kept, FONT, at) < cost[1]) return null;
  const slots = whole(kept, circle);
  slots[circle - 1] = spent(kept, circle) - 1;
  return markUse({ ...kept, slots }, FONT, (kept.uses?.[FONT] ?? 0) + cost[1]);
}

/** The two rows of presses under the Font of Magic, each greyed where it cannot be done now. */
export function fontControls(sheet: Sheet, kept: Kept): Html {
  const at = sorcererLevel(sheet);
  if (at < 2) return raw('');
  const circles = sheet.spellSlots.max.flatMap((n, i) => (n > 0 && i < 5 ? [i + 1] : []));
  const press = (dir: 'points' | 'slot', circle: number, words: string, ok: boolean) =>
    h`<button type="button" class="roll-pill font-step" data-p="font" data-dir="${dir}" data-circle="${circle}" ${ok ? '' : 'disabled'}>${words}</button>`;
  return h`<div class="font-steps">
    <div role="group" aria-label="Ячейку в единицы"><small>Ячейку в единицы:</small>${circles.map(
      (c) =>
        press(
          'points',
          c,
          `${String(c)} кр. → +${String(c)}`,
          slotToPoints(sheet, kept, c) !== null,
        ),
    )}</div>
    <div role="group" aria-label="Единицы в ячейку"><small>Единицы в ячейку:</small>${COST.filter(
      ([c, , from]) => at >= from && slotsOf(sheet, c) > 0,
    ).map(([c, cost]) =>
      press(
        'slot',
        c,
        `−${String(cost)} → ${String(c)} кр.`,
        pointsToSlot(sheet, kept, c) !== null,
      ),
    )}</div>
  </div>`;
}
