/**
 * When a word that did not reach the book goes again. A stalled line or a book just being drawn anew
 * answers nothing or nobody, and the next beat of the link may be half a minute away: so a few tries
 * follow by themselves, each later than the one before. After them the beat takes over (`card-link.ts`):
 * a book closed for the evening is not asked for ever, the whole table shares one address at the relay.
 */
const WAITS_MS = [3_000, 6_000, 12_000] as const;

export interface Missed {
  /** How long to wait after a miss; null when the tries are spent. */
  readonly next: () => number | null;
  /** The book heard, or there is something new to say: the tries begin anew. */
  readonly over: () => void;
}

export function missedWords(): Missed {
  let n = 0;
  return {
    next: () => {
      const wait = WAITS_MS[n] ?? null;
      n += 1;
      return wait;
    },
    over: () => {
      n = 0;
    },
  };
}
