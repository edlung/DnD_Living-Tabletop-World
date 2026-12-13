import type { Throw } from './engine/engine.ts';

// Seconds within each microphone take, measured at the first table contact and the final wobble.
const takes = {
  '1d4': [0.03, 0.434],
  '1d6': [0.026, 0.544],
  '1d8': [0.028, 0.596],
  '1d10': [0.03, 0.51],
  '1d12': [0.03, 0.51],
  '1d20': [0.03, 0.504],
  '2d6': [0.234, 0.579],
  '2d10': [0.238, 0.775],
  '2d20': [0.235, 0.715],
  '4d6': [0.245, 0.67],
  '8d6': [0.245, 0.8],
} as const;

export type DiceTake = keyof typeof takes;

/** A percentile die is two physical d10s. A handful gets one ensemble recording. */
export function takeForDice(dice: readonly { sides: number }[]): DiceTake | null {
  if (!dice.length) return null;
  const sides = dice.flatMap((die) => (die.sides === 100 ? [10, 10] : [die.sides]));
  const exact = String(sides.length) + 'd' + String(sides[0]);
  if (sides.every((side) => side === sides[0]) && Object.hasOwn(takes, exact)) {
    return exact as DiceTake;
  }
  if (sides.length >= 6) return '8d6';
  if (sides.length >= 3) return '4d6';
  return '2d6';
}

export interface RecordedPassage {
  readonly at: number;
  readonly offset: number;
  readonly length: number;
  readonly rate: number;
  readonly pan: number;
}

export function landingPassage(take: DiceTake, duration: number): RecordedPassage {
  const offset = takes[take][1];
  return { at: 0, offset, length: duration - offset, rate: 1, pan: 0 };
}

/** Keep the take intact for a short throw. On a long one, hold its own quiet ending for the stop. */
export function passagesForThrow(
  take: DiceTake,
  seconds: number,
  motion: Pick<Throw, 'hits' | 'rolling' | 'duration'>,
): RecordedPassage[] {
  const first = motion.hits.find((hit) => !hit.withDie) ?? motion.rolling[0] ?? motion.hits[0];
  if (!first) return [];
  const lastHit = motion.hits.at(-1);
  const lastRoll = motion.rolling.at(-1);
  const last = (lastRoll?.time ?? -1) > (lastHit?.time ?? -1) ? lastRoll : lastHit;
  const end = Math.min(motion.duration, (last ?? first).time + 0.12);
  const [contact, split] = takes[take];
  const rate = Math.max(
    0.94,
    Math.min(1.06, (seconds - contact) / Math.max(0.01, end - first.time)),
  );
  const at = Math.max(0, first.time - contact / rate);
  const offset = Math.max(0, contact - first.time * rate);
  const whole = { at, offset, length: seconds - offset, rate, pan: first.pan };
  if (end < at + whole.length / rate + 0.16) return [whole];
  return [
    { ...whole, length: split - offset },
    {
      at: end - (seconds - split) / rate,
      offset: split,
      length: seconds - split,
      rate,
      pan: last?.pan ?? first.pan,
    },
  ];
}
