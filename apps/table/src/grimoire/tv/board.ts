import type { Campaign, Encounter } from '../../data.ts';
import type { Fighter } from '../../link.ts';
import type { Look } from '../look.ts';
import type { Eye } from '../world/pieces.ts';
import type { Vec3 } from '../world/vec.ts';

/** The board of a fight: how large it lies on the table, who stands on it, and where the eye is. */
const BOARD_W = 15;
const BOARD_H = 9.4;
export const MIDDLE_Z = 1.5;
export const LIFT = 0.14;

export interface Board {
  readonly cols: number;
  readonly rows: number;
  /** A square's side on the table. */
  readonly unit: number;
  readonly at: (x: number, y: number) => Vec3;
}
export function boardOf(encounter: Encounter | null | undefined): Board {
  const [cols, rows] = encounter?.map?.grid ?? [
    encounter?.battlefield.width ?? 14,
    encounter?.battlefield.height ?? 10,
  ];
  const unit = Math.min(BOARD_W / cols, BOARD_H / rows);
  return {
    cols,
    rows,
    unit,
    at: (x, y) => [(x + 0.5 - cols / 2) * unit, LIFT, MIDDLE_Z + (y + 0.5 - rows / 2) * unit],
  };
}

export const fallen = (f: Fighter): boolean => f.hp !== null && f.hp <= 0;

/** The picture a fighter stands on the board as. */
export function fighterArt(campaign: Campaign, look: Look, f: Fighter): string | null {
  const key = f.source ?? f.id;
  if (campaign.heroes.some((hero) => hero.key === key)) return look.figure(key) ?? f.img;
  return look.foe(f.id) ?? look.figure(key) ?? f.img;
}

/** The eye over a fight: as near as everyone still standing allows, never nearer than a third. */
export function eyeOver(board: Board, fighters: readonly Fighter[]): Eye {
  const alive = fighters.filter((f) => !fallen(f));
  const all = alive.length ? alive : fighters;
  const xs = all.map((f) => f.x);
  const ys = all.map((f) => f.y);
  const [x0, x1] = [
    Math.max(0, Math.min(...xs) - 1.5),
    Math.min(board.cols, Math.max(...xs) + 2.5),
  ];
  const [y0, y1] = [Math.max(0, Math.min(...ys) - 2), Math.min(board.rows, Math.max(...ys) + 2)];
  const middle = board.at((x0 + x1) / 2 - 0.5, (y0 + y1) / 2 - 0.5);
  const [wide, deep] = [((x1 - x0) * board.unit) / 13, ((y1 - y0) * board.unit) / 7.4];
  const near = Math.max(wide, deep, 0.42);
  // A long narrow board is looked at more from above, so that its squares are not slits.
  const flat = Math.min(1, Math.max(0, wide / deep - 1));
  // Whoever stands at the near edge would be behind the slip of paper, at the far one behind the
  // cards of the turns: the eye goes back for them.
  const [least, most] = [Math.min(...ys), Math.max(...ys)];
  const low = most >= board.rows - 2.5;
  const high = least < 1.5;
  // With the near edge free it looks further up instead, as far as the wood before those who stand
  // nearest allows, and goes back for the rest.
  const wanted = high ? 1.1 + 1.1 * Math.max(0, 1 - least) : 0;
  const room = (board.rows - 1 - most) * board.unit * 0.6;
  const back = low ? (high ? 1.24 : 1.1) : 1 + Math.max(0, wanted - room) * 0.07;
  const k = Math.min(1.06, near) * back;
  const up = low ? (high ? 0.4 : 1.25) : 0.25 - Math.min(wanted, room);
  const at: Vec3 = [middle[0], 0, middle[2] + up * k];
  return {
    eye: [at[0] * 0.92, (12.6 + 1.5 * flat) * k, at[2] + (10.85 - 1.9 * flat) * k],
    at,
    fov: 33,
    soft: 0.35,
    slow: 1.5,
    focus: at,
  };
}

/**
 * Down among the figures: the one who acts, and whom they reach, with the altarpiece behind them.
 * Null when nobody of them stands on the board.
 */
export function eyeAmong(
  board: Board,
  fighters: readonly Fighter[],
  ids: readonly string[],
): Eye | null {
  const seen = ids
    .flatMap((id) => fighters.filter((f) => f.id === id))
    .map((f) => board.at(f.x, f.y));
  const first = seen[0];
  if (!first) return null;
  const xs = seen.map((p) => p[0]);
  const zs = seen.map((p) => p[2]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const tall = 2.4 * 0.84 * Math.max(0.78, board.unit);
  const k = Math.max(tall * 0.4, (x1 - x0 + tall * 2.1) / 9.4, (z1 - z0 + 2.6) / 7);
  // Two far apart are shown from above, where the whole board can be seen.
  if (k > 1.35) return null;
  const at: Vec3 = [(x0 + x1) / 2, tall * 0.62, (z0 + z1) / 2];
  const side = first[0] > 0 ? -1 : 1;
  return {
    eye: [at[0] + side * 1.5 * k, 3.7 * k + 0.5, Math.max(z1, at[2]) + 8.1 * k],
    at,
    fov: 32,
    focus: first,
    soft: 0.9,
    slow: 1.9,
  };
}

/** Where the dice of a throw come to rest: beside the figure, clear of the slip of paper. */
export function landing(count: number, atFight: boolean): { x: number; y: number; size: number }[] {
  const [x, y, size] = atFight ? [0.77, 0.74, 0.1] : [0.8, 0.6, 0.155];
  if (count === 1) return [{ x, y, size }];
  // A handful lies in rows of three, each die a little smaller.
  const small = size * (count <= 3 ? 0.72 : count <= 6 ? 0.58 : 0.46);
  const across = Math.min(3, count);
  // The last die of a row stays whole on the glass.
  const middle = Math.min(x, 0.97 - ((across - 1) / 2) * small * 1.25 - small * 0.5625);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / across);
    const col = i % across;
    return {
      x: middle + (col - (across - 1) / 2) * small * 1.25,
      y: y + (row - (Math.ceil(count / across) - 1) / 2) * small * 2.15,
      size: small,
    };
  });
}
