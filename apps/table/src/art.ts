import { h } from './html.ts';
import type { Sides } from './roll.ts';

/**
 * The controls a book has painted for itself (its pack's `ui/`, from
 * `campaigns/interface/table-ui/<book>/`): the dice of the DM's tray and the player's thumb and the
 * icons of the six abilities and eighteen skills, by Codex CLI in that book's own style. A book
 * without them shows drawn dice shapes and plain skill rows. The dice faces are blank; numerals
 * are printed over them here.
 */
export type BookArt = Readonly<Record<string, string>>;

export const diceArt = (art: BookArt, sides: Sides): string | undefined =>
  art[`dice-d${String(sides)}`];

/** An ability (`str` … `cha`) or a skill (`acrobatics` …). */
export const skillArt = (art: BookArt, key: string): string | undefined => art[`skill-${key}`];

/** A die of the tray or the player's thumb: the book's painted die, its numeral printed over. */
export const dieFace = (art: BookArt, s: Sides) => {
  const picture = diceArt(art, s);
  const label = s === 100 ? '%' : String(s);
  return picture
    ? h`<span class="die-art d${s}"><img src="${picture}" alt="" /><span class="die-n">${label}</span></span>`
    : h`<span class="die-shape d${s}">${label}</span>`;
};
