import type { FightState } from '../link.ts';

/**
 * Whose turn it is in the fight, from the DM's book to the players' cards (offline Stage 1550, ADR
 * 0095). Only what the TV shows anyway: the round, the name of the figure that acts, and — by the
 * heroes' keys — whether it is a hero and which hero acts after it. No hit points, no numbers, no
 * word of the DM's. `on` is false when no fight goes on.
 */
export interface RemoteTurn {
  readonly on: boolean;
  readonly round: number;
  /** The hero whose turn it is; null while a foe or another figure acts. */
  readonly at: string | null;
  /** The acting figure's name, as the TV says it. */
  readonly name: string;
  /** The hero who acts next after the acting figure, when the very next figure is a hero. */
  readonly next: string | null;
}

export const NO_TURN: RemoteTurn = { on: false, round: 0, at: null, name: '', next: null };

const NAME_MAX = 60;

/** The book's side: the turn of a fight going on, with the figures out of it passed over. */
export function turnOf(
  state: FightState,
  heroes: readonly string[],
  out: (index: number) => boolean,
): RemoteTurn {
  const count = state.fighters.length;
  const acting = state.fighters[state.turn];
  if (!acting) return NO_TURN;
  const heroOf = (index: number): string | null => {
    const f = state.fighters[index];
    const key = f?.kind === 'hero' ? (f.source ?? f.id) : null;
    return key !== null && heroes.includes(key) ? key : null;
  };
  let after = -1;
  for (let step = 1; step < count; step += 1) {
    const index = (state.turn + step) % count;
    if (out(index)) continue;
    after = index;
    break;
  }
  return {
    on: true,
    round: state.round,
    at: heroOf(state.turn),
    name: acting.name.slice(0, NAME_MAX),
    next: after >= 0 ? heroOf(after) : null,
  };
}

const key = (x: unknown): string | null =>
  typeof x === 'string' && x.length > 0 && x.length <= 80 ? x : null;

/** The card's side: every field read anew. */
export function readTurn(body: Readonly<Record<string, unknown>>): RemoteTurn | null {
  if (body['on'] === false) return NO_TURN;
  const { round, name } = body;
  if (body['on'] !== true || typeof round !== 'number' || !Number.isInteger(round)) return null;
  if (round < 1 || round > 999 || typeof name !== 'string' || name.length > NAME_MAX) return null;
  return { on: true, round, at: key(body['at']), name, next: key(body['next']) };
}

/** What the card says of it to its own hero. */
export type TurnWord = 'yours' | 'next' | 'other' | 'none';

export const wordFor = (turn: RemoteTurn, hero: string): TurnWord =>
  !turn.on ? 'none' : turn.at === hero ? 'yours' : turn.next === hero ? 'next' : 'other';
