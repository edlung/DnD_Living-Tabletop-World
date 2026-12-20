import type { Sheet } from '../data.ts';
import { SPELLS, spellDice } from './spells.ts';
import { discipleBonus } from './subclass.ts';

/**
 * A spell cast with a higher slot (offline Stage 1690, ADR 0108): where a spell's higher slot adds
 * dice of its own kind («+1к8 за каждый круг выше 1-го»), the card counts the roll for each circle
 * the hero has slots of above the spell's own, so a player presses «Ячейкой 3-го: 4к8» rather than
 * adding dice in the head. A Warlock's slots are all of one circle: only that one is offered.
 */
const MORE = /^\+(\d+)к(\d+) за каждый круг выше (\d)-го$/;

/** The dice a higher slot adds a circle, or null for a spell whose higher slot does other things. */
export function extraDice(id: string): { readonly count: number; readonly sides: number } | null {
  const spell = SPELLS[id];
  const found = MORE.exec(spell?.up ?? '');
  if (!spell?.dice || !found) return null;
  const sides = Number(found[2]);
  if (sides !== spell.dice.sides || Number(found[3]) !== spell.level) return null;
  return { count: Number(found[1]), sides };
}

/** The roll at each higher circle the sheet has slots of: [[circle, «4к8+3»], …]. */
export function upcastRolls(sheet: Sheet, id: string): [number, string][] {
  const spell = SPELLS[id];
  const more = extraDice(id);
  const base = spellDice(sheet, id);
  if (!spell || !more || !base || spell.level < 1) return [];
  const found = /^(\d+)к(\d+)(.*)$/.exec(base);
  if (!found) return [];
  const [, count = '0', sides = '0', tail = ''] = found;
  const rolls: [number, string][] = [];
  sheet.spellSlots.max.forEach((slots, i) => {
    const circle = i + 1;
    if (slots <= 0 || circle <= spell.level) return;
    const dice = Number(count) + more.count * (circle - spell.level);
    // A Life cleric's healing grows with the slot's circle too (Disciple of Life).
    const life =
      spell.dice?.kind === 'heal'
        ? discipleBonus(sheet, circle) - discipleBonus(sheet, spell.level)
        : 0;
    const plus = Number(tail.replace('−', '-') || '0') + life;
    const said = plus === 0 ? '' : plus > 0 ? `+${String(plus)}` : `−${String(-plus)}`;
    rolls.push([circle, `${String(dice)}к${sides}${said}`]);
  });
  return rolls;
}
