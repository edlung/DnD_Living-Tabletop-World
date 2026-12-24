import type { Sheet } from '../data.ts';
import { hurtAtZero, type DeathSaves } from '../fight/rules.ts';
import { NO_SAVES } from './death.ts';
import { HIT_DIE } from '../levels.ts';
import { level } from '../sheet.ts';
import { mod } from '../words.ts';
import type { Condition, ConditionId } from '../fight/conditions.ts';
import { featuresAt, type Recharge } from './features.ts';
import type { Coin, Found } from './purse.ts';
import type { Rise } from '../rises.ts';

/**
 * What a hero's card keeps on the player's phone (offline Stages 1250, 1340 and 1350), and the SRD
 * 5.2.1 arithmetic on it as pure functions: damage by any number (temporary hit points take it
 * first; damage at 0 is a failed death save; what is left over reaching the maximum kills),
 * healing, temporary hit points, Hit Point Dice in a Short Rest, the class features' uses, and both
 * rests. Fields added later are optional so a card kept by an older version opens as it was.
 */
export interface Kept {
  readonly hp: number;
  readonly slots: readonly number[];
  /** The maximum the hit points were kept against: a new level adds its gain (offline Stage 1310). */
  readonly max?: number;
  readonly saves?: DeathSaves;
  readonly temp?: number;
  /** Hit Point Dice spent since the last Long Rest. */
  readonly hitDice?: number;
  /** Uses spent of each class feature, by the feature's id (`features.ts`). */
  readonly uses?: Readonly<Record<string, number>>;
  /** Heroic Inspiration: the hero has it or not. */
  readonly inspired?: boolean;
  /** Coins by kind (offline Stage 1360, `purse.ts`). */
  readonly coins?: Readonly<Partial<Record<Coin, number>>>;
  /** What the hero found and the player wrote down. */
  readonly found?: readonly Found[];
  /** The conditions the player marked (exhaustion has its own level). */
  readonly conditions?: readonly ConditionId[];
  readonly exhaustion?: number;
  readonly concentrating?: boolean;
  /** The spell the hero holds, when the card cast it. */
  readonly focus?: string;
  /** The last spell cast with «Сотворить», for the master to see. */
  readonly cast?: { readonly id: string; readonly at: number };
  /** What the player writes for themself; the book keeps it with the hero and shows it to nobody. */
  readonly notes?: string;
  /** The name the player gave the hero, until the master's book has taken it. */
  readonly called?: string;
  /** Who the hero is, in the player's own words: a hero the book does not know (ADR 0122). */
  readonly about?: string;
  /** What stays with the hero from the stories before this one. */
  readonly lasting?: readonly Lasting[];
  /** How the hero grew at the levels that ask (ADR 0123). */
  readonly rises?: readonly Rise[];
  /** What the DM's fight puts on the hero (offline Stage 1400): kept apart from the player's marks. */
  readonly fromDm?: {
    readonly conditions: readonly Condition[];
    readonly concentrating: boolean;
  };
}

/** A technique or a gift a hero brought from another story; `spent` once it was used in this one. */
export interface Lasting {
  readonly title: string;
  readonly text: string;
  readonly spent?: boolean;
}

const whole = (n: number): number => Math.max(0, Math.round(Number.isFinite(n) ? n : 0));

/** The hero's Hit Point Dice: the die and how many are left. */
export function hitDice(sheet: Sheet, kept: Kept): { sides: number; left: number; total: number } {
  const total = level(sheet);
  const sides = HIT_DIE[sheet.classes[0]?.classId ?? ''] ?? 8;
  return { sides, total, left: Math.max(0, total - (kept.hitDice ?? 0)) };
}

/**
 * Damage by a number: temporary hit points first, then hit points. At 0 already, a hit is a failed
 * death saving throw (two on a critical); damage that brings the hero to 0 with as much again as
 * the maximum left over kills at once (SRD 5.2.1, «Instant Death»).
 */
export function takeDamage(kept: Kept, max: number, amount: number, critical = false): Kept {
  const dealt = whole(amount);
  if (dealt === 0) return kept;
  const temp = kept.temp ?? 0;
  const fromTemp = Math.min(temp, dealt);
  const rest = dealt - fromTemp;
  const saves = kept.saves ?? NO_SAVES;
  if (rest === 0) return { ...kept, temp: temp - fromTemp };
  if (kept.hp === 0) return { ...kept, temp: 0, saves: hurtAtZero(saves, critical) };
  const hp = Math.max(0, kept.hp - rest);
  const over = rest - kept.hp;
  return {
    ...kept,
    hp,
    temp: temp - fromTemp,
    saves: hp === 0 && over >= max ? { ok: 0, fail: 3 } : saves,
  };
}

/** Healing up to the maximum; any hit point back ends the dying, the saves start again. */
export function heal(kept: Kept, max: number, amount: number): Kept {
  const healed = whole(amount);
  if (healed === 0) return kept;
  return { ...kept, hp: Math.min(max, kept.hp + healed), saves: NO_SAVES };
}

/** Temporary hit points do not add up: the hero keeps the larger number. */
export const gainTemp = (kept: Kept, amount: number): Kept => ({
  ...kept,
  temp: Math.max(kept.temp ?? 0, whole(amount)),
});

/** A change of one hit point from the card's «−» and «+»: temporary ones go first on a «−». */
export const nudge = (kept: Kept, max: number, delta: number): Kept =>
  delta < 0 ? takeDamage(kept, max, -delta) : heal(kept, max, delta);

/**
 * One Hit Point Die spent in a Short Rest: the roll plus the Constitution modifier, at least 1
 * (SRD 5.2.1). None at full hit points, at 0 (unconscious) or with none left.
 */
export function hitDieRefusal(sheet: Sheet, kept: Kept, max: number): string | null {
  if (hitDice(sheet, kept).left === 0) return 'Кости хитов кончились до долгого отдыха';
  if (kept.hp === 0) return 'Без сознания кости хитов не тратят';
  if (kept.hp >= max) return 'Хиты уже полные';
  return null;
}

export function spendHitDie(
  sheet: Sheet,
  kept: Kept,
  max: number,
  roll: number,
): { kept: Kept; healed: number } {
  const healed = Math.min(max - kept.hp, Math.max(1, roll + mod(sheet.abilities.con)));
  return {
    kept: { ...kept, hp: kept.hp + healed, hitDice: (kept.hitDice ?? 0) + 1 },
    healed,
  };
}

function recharged(sheet: Sheet, kept: Kept, back: (recharge: Recharge) => number): Kept {
  const rules = new Map(featuresAt(sheet).map((f) => [f.id, f.uses?.recharge]));
  const uses = Object.entries(kept.uses ?? {}).flatMap(([id, used]) => {
    const recharge = rules.get(id);
    const left = recharge ? Math.max(0, used - back(recharge)) : used;
    return left > 0 ? [[id, left] as const] : [];
  });
  return { ...kept, uses: Object.fromEntries(uses) };
}

/**
 * What a Short Rest's end gives back: one use of some features, all of others — and a Warlock's
 * Pact Magic slots (offline Stage 1639).
 */
export const endShortRest = (sheet: Sheet, kept: Kept): Kept => {
  const next = recharged(sheet, kept, (r) =>
    r === 'short-one' ? 1 : r === 'short-all' ? Infinity : 0,
  );
  return sheet.classes[0]?.classId === 'warlock' ? { ...next, slots: [] } : next;
};

/** Eight hours of sleep: no spell is held through them. */
function withoutFocus(kept: Kept): Kept {
  const next = { ...kept, concentrating: false };
  delete next.focus;
  return next;
}

/**
 * A Long Rest (SRD 5.2.1): all hit points and Hit Point Dice back, every spell slot and feature use,
 * death saves cleared, temporary hit points gone, one level of Exhaustion fewer. Heroic
 * Inspiration, coins, found things and the other conditions stay as they were.
 */
export const longRest = (kept: Kept, max: number): Kept => ({
  ...withoutFocus(kept),
  hp: max,
  slots: [],
  max,
  saves: NO_SAVES,
  temp: 0,
  hitDice: 0,
  uses: {},
  // One level of Exhaustion fewer; the Unconscious of the dying ends with the hit points back.
  exhaustion: Math.max(0, (kept.exhaustion ?? 0) - 1),
  conditions: (kept.conditions ?? []).filter((id) => id !== 'unconscious'),
});

/** How many uses of a feature are left now. */
export function usesLeft(kept: Kept, id: string, max: number): number {
  return Math.max(0, max - (kept.uses?.[id] ?? 0));
}

/** One use spent (a press on a feature's action or its mark); a press on a spent mark gives it back. */
export function markUse(kept: Kept, id: string, used: number): Kept {
  const others = Object.entries(kept.uses ?? {}).filter(([key]) => key !== id);
  return { ...kept, uses: Object.fromEntries(used > 0 ? [...others, [id, used]] : others) };
}
