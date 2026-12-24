import { add, cross, dot, sub, unit, type Vec3 } from './vec.ts';

/** Where a looking eye puts the table's points on the glass. */
export interface View {
  readonly eye: Vec3;
  readonly right: Vec3;
  readonly m: Float32Array;
}

const NEAR = 0.3;
const FAR = 90;
/** The widest thing on the table fits a glass of this shape; a narrower glass steps back. */
const SHAPE = 1.62;

export function look(eye: Vec3, at: Vec3, fov: number, shape: number): View {
  const e = add(at, sub(eye, at), Math.max(1, SHAPE / shape));
  const f = unit(sub(at, e));
  const s = unit(cross(f, [0, 1, 0]));
  const u = cross(s, f);
  const k = 1 / Math.tan((fov * Math.PI) / 360);
  const depth = (FAR + NEAR) / (NEAR - FAR);
  const shift = (2 * FAR * NEAR) / (NEAR - FAR);
  const rows = (v: Vec3, by: number, move: number): number[] => [
    v[0] * by,
    v[1] * by,
    v[2] * by,
    move * by,
  ];
  const x = rows(s, k / shape, -dot(s, e));
  const y = rows(u, k, -dot(u, e));
  const back = rows([-f[0], -f[1], -f[2]], 1, dot(f, e));
  const m = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    const z = back[c] ?? 0;
    m[c * 4] = x[c] ?? 0;
    m[c * 4 + 1] = y[c] ?? 0;
    m[c * 4 + 2] = z * depth + (c === 3 ? shift : 0);
    m[c * 4 + 3] = -z;
  }
  return { eye: e, right: s, m };
}

/** A point of the table as shares of the glass: from the left, from the top. */
export function onGlass(view: View, p: Vec3): [number, number] {
  const { m } = view;
  const at = (i: number): number =>
    (m[i] ?? 0) * p[0] + (m[i + 4] ?? 0) * p[1] + (m[i + 8] ?? 0) * p[2] + (m[i + 12] ?? 0);
  const w = at(3) || 1;
  return [at(0) / w / 2 + 0.5, 0.5 - at(1) / w / 2];
}
