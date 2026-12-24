import FACING from './looks/facing.json' with { type: 'json' };

/**
 * Which way the painted figures look, and which way they ought to (the owner, 2026-12-24: «противники
 * не стоят друг к другу лицом»). Nearly every miniature of the library was painted turned to the
 * right, heroes and foes alike, so whoever stands on the right had their back to the fight.
 * `looks/facing.json` names the others by the picture's own name: `l` looks to the left, `f` has no
 * side. A figure it does not know looks to the right; a portrait is never turned over.
 */
type Side = -1 | 0 | 1;
const LEFT: Side = -1;
const RIGHT: Side = 1;

const known: Readonly<Record<string, Readonly<Partial<Record<'l' | 'f', string>>>>> = FACING;
const read = new Map<string, Readonly<Record<'l' | 'f', ReadonlySet<string>>>>();
function ofBook(id: string): Readonly<Record<'l' | 'f', ReadonlySet<string>>> {
  const had = read.get(id);
  if (had) return had;
  const set = (names: string | undefined) => new Set((names ?? '').split(' '));
  const made = { l: set(known[id]?.l), f: set(known[id]?.f) };
  read.set(id, made);
  return made;
}

/** The side a picture is painted to: `packs/<book>/img/<name>.webp`, `books/<book>/<name>.webp`. */
export function paintedTo(src: string | null | undefined): Side {
  const found = /([^/]+)\/(?:img\/)?([^/]+?)(?:\.t)?\.webp(?:[?#].*)?$/.exec(src ?? '');
  const name = found?.[2] ?? '';
  if (!/^(mini|foe|token|m)-/.test(name)) return 0;
  const { l, f } = ofBook(found?.[1] ?? '');
  return l.has(name) ? LEFT : f.has(name) ? 0 : RIGHT;
}

/** Whether the picture is to be turned over to look that way. */
export const turnedOver = (src: string | null | undefined, to: number): boolean =>
  to !== 0 && paintedTo(src) === -Math.sign(to);

interface Stands {
  readonly id: string;
  readonly side: 'party' | 'hostile' | 'neutral';
  readonly x: number;
  readonly y: number;
}

/**
 * Where each of those on a board looks: at the opponent, the nearest one first; those who act on each
 * other now (`pair`, the one who acts first) look at one another. Straight before or behind there is
 * no side to turn to, so the others decide; with nobody to look at, the middle of the board does.
 */
export function gazes(
  all: readonly Stands[],
  cols: number,
  pair: readonly string[] = [],
): ReadonlyMap<string, number> {
  const [first, ...others] = pair.flatMap((id) => all.find((f) => f.id === id) ?? []);
  const out = new Map<string, number>();
  for (const f of all) {
    const partner = f === first ? others[0] : others.includes(f) ? first : undefined;
    const now = partner ? Math.sign(partner.x - f.x) : 0;
    let pull = 0;
    for (const other of all) {
      if (other.side === f.side || other.side === 'neutral') continue;
      const [dx, dy] = [other.x - f.x, other.y - f.y];
      // To the fourth power: one near outweighs a crowd further off.
      pull += Math.sign(dx) / (dx * dx + dy * dy || 1) ** 2;
    }
    out.set(f.id, now || Math.sign(pull) || (f.x + 0.5 <= cols / 2 ? 1 : -1));
  }
  return out;
}
