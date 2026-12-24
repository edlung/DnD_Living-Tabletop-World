import type { Vec3 } from '../world/vec.ts';

/** The altarpiece's width on the table, and how far it stands. */
export const WIDE = 15;
export const FAR = -5;
/** How far the wings are folded. */
const FOLD = 0.42;

interface Place {
  /** A point at the foot of the altarpiece. */
  readonly at: Vec3;
  /** Which way its width goes there, and where it looks. */
  readonly along: Vec3;
  readonly out: Vec3;
}
/** Where a share of the picture's width stands on the table once the wings are folded. */
export function folded(x: number, left: number, right: number): Place {
  const flat = (share: number): number => (share - 0.5) * WIDE;
  const [c, s] = [Math.cos(FOLD), Math.sin(FOLD)];
  if (x < left) {
    const off = (left - x) * WIDE;
    return { at: [flat(left) - off * c, 0, FAR + off * s], along: [c, 0, -s], out: [s, 0, c] };
  }
  if (x > right) {
    const off = (x - right) * WIDE;
    return { at: [flat(right) + off * c, 0, FAR + off * s], along: [c, 0, s], out: [-s, 0, c] };
  }
  return { at: [flat(x), 0, FAR], along: [1, 0, 0], out: [0, 0, 1] };
}
