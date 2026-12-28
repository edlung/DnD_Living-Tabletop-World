import type { View } from './camera.ts';
import type { Panel, Piece, Tall } from './pieces.ts';
import type { Texture } from './textures.ts';
import { add, apart, cross, mul, unit, type Vec3 } from './vec.ts';

/** A piece on its way: where it is now, while `to` says where it goes. */
export interface Standing {
  to: Piece;
  pos: Vec3;
  /** Where it is drawn: its place, or aside from it while a blow shakes it. */
  at: Vec3;
  /** Seen, 0 to 1. */
  a: number;
  lie: number;
  /** How fast it is falling over. */
  tip: number;
  /** 1 as painted, -1 turned over; between them the figure turns on its base. */
  side: number;
  h: number;
  /** A carried figure's way: 1 at its start, 0 at its end. */
  hop: number;
  hopFrom: Vec3;
  hopLen: number;
  /** The painting that gives way to the new one, as it hung, and how far the new one has come. */
  was: Panel | null;
  m: number;
  gone: boolean;
  /** What a blow does to a figure: it starts from its place, and flares up (1 to 0). */
  jolt: number;
  push: Vec3;
  flare: Vec3;
}

export const UP: Vec3 = [0, 1, 0];
export const sideOf = (p: Piece): number => (p.kind === 'tall' && p.flip ? -1 : 1);

/** A flat picture set into space: the middle of its foot, its width, its height, where it looks. */
export interface Plane {
  readonly C: Vec3;
  readonly U: Vec3;
  readonly V: Vec3;
  readonly n: Vec3;
}

/** How far the base's middle lies over the picture's lower edge, as a share of its height. */
const footing = (p: Tall, it: Standing, wide: number): number =>
  p.foot ?? Math.min(0.09, (wide * 0.16) / it.h);

/** Half of what the figure stands on, on the table. */
export function base(it: Standing, texture: Texture): number {
  const w = (it.h * texture.size[0]) / texture.size[1];
  const [from, to] = texture.facts.foot;
  return Math.max(0.12 * w, ((to - from) * w) / 2);
}

export function stands(view: View, it: Standing, p: Tall, texture: Texture): Plane {
  const w = ((it.h * texture.size[0]) / texture.size[1]) * (p.uv?.[2] ?? 1);
  const s = p.along ?? unit([view.right[0], 0, view.right[2]]);
  const back = unit(cross(s, UP));
  // Flat figures lean back a little when they are looked at from above.
  const down = Math.min(1, Math.max(0, (view.eye[1] - it.at[1]) / apart(view.eye, it.at)));
  const lean = p.lean === false ? 0 : Math.min(0.62, down * 0.72);
  const up = unit([-back[0] * lean, Math.cos(lean * 0.9), -back[2] * lean]);
  const n: Vec3 = p.along ? back : [back[0], 0.3, back[2]];
  let U = mul(s, it.side * w);
  let V = mul(up, it.h);
  // The middle of the base stands on the middle of the square.
  let C = add(it.at, up, -footing(p, it, base(it, texture) * 2) * it.h);
  if (it.lie > 0.01) {
    // Knocked over: the figure lies on its side, as on any table.
    const a = it.lie * 1.42 * sideOf(p);
    const [c, q] = [Math.cos(a), Math.sin(a)];
    const [side, high] = [mul(s, sideOf(p)), up];
    U = mul(add(mul(side, c), high, -q), w);
    V = mul(add(mul(side, q), high, c), it.h);
    C = add(C, up, it.lie * w * 0.32);
  }
  return { C, U, V, n };
}
