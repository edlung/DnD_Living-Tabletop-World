import type { Fighter, FightState } from '../link.ts';
import { LIBRARY_PICTURE } from '../story/paths.ts';

/**
 * The board of a fight on the players' phones (docs/GRIMOIRE_PLAN.md, step 2). The book tells what
 * the TV shows anyway: who stands where, who is down, and — for the hero whose turn it is — the
 * squares the hero can still reach. No hit points, no numbers, no word of the DM's. A player leads
 * the own figure to one of those squares (`RemoteMove`); the book moves it, or leaves it where it is.
 */
export interface FieldFigure {
  readonly name: string;
  readonly side: 'party' | 'hostile' | 'neutral';
  readonly x: number;
  readonly y: number;
  /** The hero's key, or the fighter's own name in the fight. */
  readonly key: string;
  readonly hero: boolean;
  readonly down: boolean;
}
export interface RemoteField {
  readonly fight: string;
  readonly w: number;
  readonly h: number;
  /** The hero whose turn it is, and where they can still go. */
  readonly at: string | null;
  readonly reach: readonly (readonly [number, number])[];
  readonly figures: readonly FieldFigure[];
  /** What just happened, in the words the TV shows; '' when it says nothing. */
  readonly said: string;
  /** The board's painting and the strangers' figures, when no book on the phone has them (ADR 0124). */
  readonly map?: string;
  readonly faces?: Readonly<Record<string, string>>;
}
export interface RemoteMove {
  readonly v: 1;
  readonly campaign: string;
  readonly hero: string;
  readonly fight: string;
  readonly x: number;
  readonly y: number;
}

const MOST = 40;
const SIDES = { p: 'party', h: 'hostile', n: 'neutral' } as const;
const digit = (n: number): string => n.toString(36);

/** The body of the book's word: short enough for the relay's small message. */
export function fieldBody(
  state: FightState,
  grid: readonly [number, number],
  heroes: readonly string[],
  reach: readonly { readonly x: number; readonly y: number }[],
  gone: (f: Fighter) => 'out' | 'down' | null,
  /** The painting of the board, for phones that have no book of it. */
  map?: string,
): Record<string, unknown> {
  const acting = state.fighters[state.turn];
  const keyOf = (f: Fighter) => f.source ?? f.id;
  return {
    on: true,
    ...(map
      ? {
          map,
          faces: Object.fromEntries(
            state.fighters.flatMap((f) =>
              f.kind !== 'hero' && f.img && LIBRARY_PICTURE.test(f.img)
                ? [[keyOf(f).split('#')[0] ?? '', f.img]]
                : [],
            ),
          ),
        }
      : {}),
    fight: state.encounter,
    said: (state.event ?? '').slice(0, 120),
    grid,
    at: acting?.kind === 'hero' && heroes.includes(keyOf(acting)) ? keyOf(acting) : null,
    reach: reach
      .filter((c) => c.x < 36 && c.y < 36)
      .map((c) => digit(c.x) + digit(c.y))
      .join(''),
    who: state.fighters
      .filter((f) => gone(f) !== 'out')
      .slice(0, MOST)
      .map((f) => [
        f.name.slice(0, 40),
        f.side === 'party' ? 'p' : f.side === 'hostile' ? 'h' : 'n',
        f.x,
        f.y,
        keyOf(f),
        f.kind === 'hero' ? 1 : 0,
        gone(f) === 'down' ? 1 : 0,
      ]),
  };
}

/** A picture of this site's books, nothing else. */
const address = (x: unknown): x is string =>
  typeof x === 'string' && LIBRARY_PICTURE.test(x) && !x.includes('..');
const whole = (x: unknown, below: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < below;
const text = (x: unknown, most: number): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= most;

/** The phone's side: every field read anew. Null: not a field, or no fight goes on. */
export function readField(body: Readonly<Record<string, unknown>>): RemoteField | null {
  const { fight, grid, at, reach, who } = body;
  if (body['on'] !== true || !text(fight, 80) || !Array.isArray(grid) || !Array.isArray(who))
    return null;
  const [w, h] = grid as unknown[];
  if (!whole(w, 61) || !whole(h, 61) || !w || !h || who.length > MOST) return null;
  if (typeof reach !== 'string' || !/^(?:[0-9a-z]{2}){0,1300}$/.test(reach)) return null;
  const figures: FieldFigure[] = [];
  for (const entry of who as unknown[]) {
    if (!Array.isArray(entry)) return null;
    const [name, side, x, y, key, hero, down] = entry as unknown[];
    if (!text(name, 40) || !text(key, 120) || !whole(x, w) || !whole(y, h)) return null;
    if (side !== 'p' && side !== 'h' && side !== 'n') return null;
    figures.push({ name, side: SIDES[side], x, y, key, hero: hero === 1, down: down === 1 });
  }
  const squares: (readonly [number, number])[] = [];
  for (let i = 0; i < reach.length; i += 2) {
    const [x, y] = [parseInt(reach.charAt(i), 36), parseInt(reach.charAt(i + 1), 36)];
    if (x < w && y < h) squares.push([x, y]);
  }
  return {
    fight,
    w,
    h,
    at: text(at, 80) ? at : null,
    reach: squares,
    figures,
    said: text(body['said'], 120) ? body['said'] : '',
    ...(address(body['map']) ? { map: body['map'] } : {}),
    ...(typeof body['faces'] === 'object' && body['faces'] !== null
      ? {
          faces: Object.fromEntries(
            Object.entries(body['faces'])
              .slice(0, 12)
              .filter((one): one is [string, string] => text(one[0], 120) && address(one[1])),
          ),
        }
      : {}),
  };
}

/** The book's side of a player's move: only a hero of its own, and whole squares. */
export function readMove(
  value: unknown,
  campaign: string,
  heroes: readonly string[],
): RemoteMove | null {
  if (typeof value !== 'object' || value === null) return null;
  const { v, campaign: of, hero, fight, x, y } = value as Record<string, unknown>;
  if (v !== 1 || of !== campaign || !text(hero, 80) || !heroes.includes(hero)) return null;
  if (!text(fight, 80) || !whole(x, 60) || !whole(y, 60)) return null;
  return { v: 1, campaign, hero, fight, x, y };
}

// ---- What this phone heard last ----
type Hears = (field: RemoteField | null) => void;
const hearers = new Set<Hears>();
let last: RemoteField | null = null;
export function heardField(body: Readonly<Record<string, unknown>>): void {
  last = readField(body);
  for (const hear of hearers) hear(last);
}
/** Hears the board of the fight from now on, and at once what is known of it. */
export function onField(hear: Hears): () => void {
  hearers.add(hear);
  hear(last);
  return () => {
    hearers.delete(hear);
  };
}
