import { signed } from './words.ts';

/**
 * The table's dice arithmetic (offline Stage 1240, plan §4.3: fair by construction). Every value
 * comes from the device's cryptographic random source, drawn without bias (rejection sampling); the
 * 3D throw is simulated afterwards and its labels set so the face on top shows that value
 * (`@ltw/dice` `landOn`). The animation never decides a number.
 */
export type Sides = 4 | 6 | 8 | 10 | 12 | 20 | 100;

export interface DieResult {
  readonly sides: Sides;
  readonly value: number;
  readonly dropped?: boolean;
}

export interface RollSpec {
  readonly label: string;
  readonly dice: readonly { readonly sides: Sides; readonly count: number }[];
  readonly modifier: number;
  readonly mode?: 'advantage' | 'disadvantage' | null;
}

export interface RollResult {
  readonly id: string;
  readonly label: string;
  readonly formula: string;
  readonly dice: readonly DieResult[];
  readonly modifier: number;
  readonly total: number;
  /** A single d20 showing 20 or 1 (after advantage or disadvantage). */
  readonly natural: 'twenty' | 'one' | null;
  readonly mode: 'advantage' | 'disadvantage' | null;
}

const SIDES: readonly Sides[] = [4, 6, 8, 10, 12, 20, 100];

/** A source of 32-bit words: the device's cryptographic one, or a test's. */
export type Words = () => number;

export const cryptoWords: Words = () => {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] ?? 0;
};

/**
 * A whole number from 1 to `sides`, each equally likely: a word above the largest multiple of
 * `sides` below 2^32 is drawn again, so no face is favoured by the remainder.
 */
export function fair(sides: number, words: Words = cryptoWords): number {
  const limit = Math.floor(0x1_0000_0000 / sides) * sides;
  for (;;) {
    const value = words() >>> 0;
    if (value < limit) return (value % sides) + 1;
  }
}

/** At most this many dice of one kind, and this many in a throw: a table never needs more. */
export const MAX_GROUP = 20;
export const MAX_DICE = 30;
export const MAX_MODIFIER = 99;

function modeOf(spec: RollSpec): RollResult['mode'] {
  const [die] = spec.dice;
  return spec.dice.length === 1 && die?.sides === 20 && die.count === 1
    ? (spec.mode ?? null)
    : null;
}

/** "2к6 + 3", the way a Russian table writes it. */
export function formulaOf(spec: RollSpec): string {
  const dice = spec.dice
    .filter((d) => d.count > 0)
    .map((d) => `${d.count === 1 ? '' : String(d.count)}к${String(d.sides)}`)
    .join(' + ');
  const effective = modeOf(spec);
  const mode =
    effective === 'advantage'
      ? ' с преимуществом'
      : effective === 'disadvantage'
        ? ' с помехой'
        : '';
  const modifier = spec.modifier === 0 ? '' : ` ${signed(spec.modifier).replace(/^([+−])/, '$1 ')}`;
  return `${dice || 'к20'}${modifier}${mode}`;
}

export function roll(spec: RollSpec, words: Words = cryptoWords): RollResult {
  const fair_ = (sides: number) => fair(sides, words);
  const dice: DieResult[] = [];
  const mode = modeOf(spec);
  if (mode) {
    const a = fair_(20);
    const b = fair_(20);
    const keepA = mode === 'advantage' ? a >= b : a <= b;
    dice.push({ sides: 20, value: a, dropped: !keepA }, { sides: 20, value: b, dropped: keepA });
  } else {
    for (const group of spec.dice) {
      for (let i = 0; i < group.count; i += 1)
        dice.push({ sides: group.sides, value: fair_(group.sides) });
    }
  }
  const counted = dice.filter((d) => !d.dropped);
  const total = counted.reduce((sum, d) => sum + d.value, 0) + spec.modifier;
  const kept = counted.length === 1 && counted[0]?.sides === 20 ? counted[0].value : null;
  return {
    id: `${String(Date.now())}-${String(fair_(1_000_000))}`,
    label: spec.label,
    formula: formulaOf(spec),
    dice,
    modifier: spec.modifier,
    total,
    natural: kept === 20 ? 'twenty' : kept === 1 ? 'one' : null,
    mode,
  };
}

/**
 * Parses "1к8+3", "2d6 − 1", "к20". Dice are only ever added (a "−1к6" term is not a roll a table
 * makes and is left out); a group keeps at most `MAX_GROUP` dice, a throw `MAX_DICE`, the modifier
 * ±`MAX_MODIFIER`. Nothing recognised is a d20.
 */
export function parse(formula: string, label: string): RollSpec {
  const dice: { sides: Sides; count: number }[] = [];
  let modifier = 0;
  let total = 0;
  const text = formula.replace(/\s+/g, '').replace(/−/g, '-').toLowerCase();
  for (const term of text.match(/[+-]?[^+-]+/g) ?? []) {
    const die = /^([+-]?)(\d*)[кd](\d+)$/.exec(term);
    if (die) {
      const sides = Number(die[3]) as Sides;
      const count = Math.min(Number(die[2] || '1'), MAX_GROUP, MAX_DICE - total);
      if (die[1] !== '-' && SIDES.includes(sides) && count > 0) {
        dice.push({ sides, count });
        total += count;
      }
    } else if (/^[+-]?\d+$/.test(term)) {
      modifier += Number(term);
    }
  }
  modifier = Math.max(-MAX_MODIFIER, Math.min(MAX_MODIFIER, modifier));
  return { label, dice: dice.length ? dice : [{ sides: 20, count: 1 }], modifier };
}

/** What the plate says under the total: the dice counted, the modifier, a die not counted. */
export function breakdown(result: RollResult): string {
  const kept = result.dice.filter((d) => !d.dropped).map((d) => String(d.value));
  const dropped = result.dice.filter((d) => d.dropped).map((d) => String(d.value));
  const modifier =
    result.modifier === 0
      ? ''
      : ` ${result.modifier < 0 ? '−' : '+'} ${String(Math.abs(result.modifier))}`;
  const aside = dropped.length ? ` · не в счёт ${dropped.join(', ')}` : '';
  return `${kept.join(' + ')}${modifier}${aside}`;
}
