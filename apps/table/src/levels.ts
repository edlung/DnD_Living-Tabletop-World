import type { Sheet } from './data.ts';
import { level } from './sheet.ts';
import { mod } from './words.ts';

/**
 * A hero at a higher level (offline Stage 1310), by the SRD 5.2.1 tables: hit points by the class's
 * hit die at its fixed average plus Constitution, the class's spell slots, attacks for a fighter.
 * Proficiency follows the level by itself (`sheet.ts`). Spells known and class features are the
 * campaign's and stay as written. Single-class sheets, as every library hero is.
 */
export const MAX_LEVEL = 20;

export const HIT_DIE: Readonly<Record<string, number>> = {
  barbarian: 12,
  fighter: 10,
  paladin: 10,
  ranger: 10,
  bard: 8,
  cleric: 8,
  druid: 8,
  monk: 8,
  rogue: 8,
  warlock: 8,
  sorcerer: 6,
  wizard: 6,
};

const FULL = new Set(['bard', 'cleric', 'druid', 'sorcerer', 'wizard']);
const HALF = new Set(['paladin', 'ranger']);

/** Spell slots of a full caster by level, 1st to 9th circle (SRD 5.2.1). */
const FULL_SLOTS: readonly (readonly number[])[] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

/** A paladin's or ranger's slots by level (SRD 5.2.1: from the first level). */
const HALF_SLOTS: readonly (readonly number[])[] = [
  [2],
  [2],
  [3],
  [3],
  [4, 2],
  [4, 2],
  [4, 3],
  [4, 3],
  [4, 3, 2],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2],
];

/** A warlock's pact slots: how many, of which circle. */
function pactSlots(at: number): number[] {
  const count = at === 1 ? 1 : at < 11 ? 2 : at < 17 ? 3 : 4;
  const circle = Math.min(5, Math.ceil(at / 2));
  const slots = Array<number>(9).fill(0);
  slots[circle - 1] = count;
  return slots;
}

/** A class's spell slots at a level, first to ninth circle; null for a class without any. */
export function slotsAt(classId: string, at: number): number[] | null {
  const row = FULL.has(classId) ? FULL_SLOTS : HALF.has(classId) ? HALF_SLOTS : null;
  if (classId === 'warlock') return pactSlots(at);
  if (!row) return null;
  const slots = Array<number>(9).fill(0);
  (row[at - 1] ?? []).forEach((n, i) => (slots[i] = n));
  return slots;
}

/** A Draconic Sorcerer's hit points beyond the die's: one a level, from the third level on. */
export const draconicHp = (classId: string, at: number): number =>
  classId === 'sorcerer' && at >= 3 ? at : 0;

const fighterAttacks = (at: number): number => (at >= 20 ? 4 : at >= 11 ? 3 : at >= 5 ? 2 : 1);
/** Feet of a Monk's Unarmored Movement at a level. */
const monkStep = (at: number): number =>
  at >= 18 ? 30 : at >= 14 ? 25 : at >= 10 ? 20 : at >= 6 ? 15 : at >= 2 ? 10 : 0;
/** The classes whose Extra Attack comes at the fifth level and stays at two. */
const TWICE = new Set(['barbarian', 'monk', 'paladin', 'ranger']);
/** Attacks an Attack action at a level: a fighter's grow, the other martial classes have two from the fifth. */
export const attacksAt = (classId: string, at: number): number =>
  classId === 'fighter' ? fighterAttacks(at) : TWICE.has(classId) && at >= 5 ? 2 : 1;

/** The sheet at `target` level, from the campaign's sheet at its own level; lower targets keep it. */
export function atLevel(sheet: Sheet, target: number): Sheet {
  const from = level(sheet);
  const to = Math.min(MAX_LEVEL, Math.max(from, Math.round(target)));
  const first = sheet.classes[0];
  if (to === from || !first) return sheet;
  const die = HIT_DIE[first.classId] ?? 8;
  const gained =
    (to - from) * (die / 2 + 1 + mod(sheet.abilities.con)) +
    draconicHp(first.classId, first.level + to - from) -
    draconicHp(first.classId, first.level);
  const hasSlots = sheet.spellSlots.max.some((n) => n > 0);
  const slots = hasSlots ? slotsAt(first.classId, first.level + to - from) : null;
  return {
    ...sheet,
    classes: [{ ...first, level: first.level + to - from }, ...sheet.classes.slice(1)],
    hitPoints: {
      max: sheet.hitPoints.max + gained,
      current: sheet.hitPoints.current + gained,
    },
    spellSlots: { ...sheet.spellSlots, max: slots ?? sheet.spellSlots.max },
    ...(first.classId === 'fighter' || TWICE.has(first.classId)
      ? {
          attacksPerAction: Math.max(
            sheet.attacksPerAction ?? 1,
            attacksAt(first.classId, first.level + to - from),
          ),
        }
      : {}),
    // A Barbarian's Fast Movement from the fifth level (no heavy armour: the builds have none).
    ...(first.classId === 'barbarian' && first.level < 5 && first.level + to - from >= 5
      ? { speedFt: sheet.speedFt + 10 }
      : {}),
    // A Ranger's Roving from the sixth level (the builds wear no heavy armour).
    ...(first.classId === 'ranger' && first.level < 6 && first.level + to - from >= 6
      ? { speedFt: sheet.speedFt + 10 }
      : {}),
    // A Monk's Unarmored Movement grows by five feet at the sixth, tenth, fourteenth and
    // eighteenth levels (ten from the second are in the build's speed).
    ...(first.classId === 'monk'
      ? { speedFt: sheet.speedFt + monkStep(first.level + to - from) - monkStep(first.level) }
      : {}),
  };
}

/** An offline code sets a floor. Once the DM leads, a correction can go back to the printed sheet. */
export function cardLevel(written: number, from: number, saved: number | null, led: boolean) {
  const initial = Math.max(written, Math.min(MAX_LEVEL, from));
  const lowest = led ? written : initial;
  return { lowest, at: Math.min(MAX_LEVEL, Math.max(lowest, saved ?? initial)) };
}
