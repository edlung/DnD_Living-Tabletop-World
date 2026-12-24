import { cross, dot, size, sub, unit, type Vec3 } from './vec.ts';

/** The six solids of the table's dice as planes with numbers, and how one lies when it has stopped. */
export type DieSides = 4 | 6 | 8 | 10 | 12 | 20;
export interface Side {
  readonly n: Vec3;
  readonly off: number;
  readonly c: Vec3;
  readonly up: Vec3;
  readonly num: number;
}
export type Mat3 = readonly [Vec3, Vec3, Vec3];

const PHI = (1 + Math.sqrt(5)) / 2;
const S = [-1, 1] as const;
const cube = S.flatMap((x) => S.flatMap((y) => S.map((z): Vec3 => [x, y, z])));
const POINTS: Readonly<Record<DieSides, readonly Vec3[]>> = {
  4: [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ],
  6: cube,
  8: S.flatMap((s): Vec3[] => [
    [s, 0, 0],
    [0, s, 0],
    [0, 0, s],
  ]),
  10: [
    ...Array.from({ length: 10 }, (_, i): Vec3 => {
      const a = (i * Math.PI) / 5;
      return [Math.cos(a), Math.sin(a), i % 2 ? 0.1056 : -0.1056];
    }),
    [0, 0, 1.05],
    [0, 0, -1.05],
  ],
  12: [
    ...cube,
    ...S.flatMap((a) =>
      S.flatMap((b): Vec3[] => [
        [0, a / PHI, b * PHI],
        [a / PHI, b * PHI, 0],
        [a * PHI, 0, b / PHI],
      ]),
    ),
  ],
  20: S.flatMap((a) =>
    S.flatMap((b): Vec3[] => [
      [0, a, b * PHI],
      [a, b * PHI, 0],
      [b * PHI, 0, a],
    ]),
  ),
};

/** How large a number is on its side. */
export const FIGURE: Readonly<Record<DieSides, number>> = {
  4: 0.42,
  6: 0.62,
  8: 0.44,
  10: 0.38,
  12: 0.4,
  20: 0.3,
};

const made = new Map<DieSides, readonly Side[]>();

/** The sides of a die, numbered so that opposite ones add up as on a bought one. */
export function solid(sides: DieSides): readonly Side[] {
  const had = made.get(sides);
  if (had) return had;
  const raw = POINTS[sides];
  const max = Math.max(...raw.map(size));
  const pts = raw.map((p): Vec3 => [p[0] / max, p[1] / max, p[2] / max]);
  const found: Omit<Side, 'num'>[] = [];
  pts.forEach((a, i) => {
    pts.slice(i + 1).forEach((b, j) => {
      for (const c of pts.slice(i + j + 2)) {
        let n = unit(cross(sub(b, a), sub(c, a)));
        let off = dot(n, a);
        if (off < 0) [n, off] = [[-n[0], -n[1], -n[2]], -off];
        if (off < 0.05 || pts.some((p) => dot(n, p) > off + 0.012)) continue;
        if (found.some((f) => dot(f.n, n) > 0.999)) continue;
        const on = pts.filter((p) => Math.abs(dot(n, p) - off) < 0.02);
        found.push({ n, off, ...middle(on, sides) });
      }
    });
  });
  const out = numbered(found, sides);
  made.set(sides, out);
  return out;
}

function middle(on: readonly Vec3[], sides: DieSides): { c: Vec3; up: Vec3 } {
  const mean = (i: 0 | 1 | 2) => on.reduce((sum, p) => sum + p[i], 0) / (on.length || 1);
  const c: Vec3 = [mean(0), mean(1), mean(2)];
  const [first = c] = on;
  const far = on.reduce((a, b) => (size(sub(b, c)) > size(sub(a, c)) + 0.001 ? b : a), first);
  const beside = on
    .filter((p) => p !== first)
    .sort((a, b) => size(sub(a, first)) - size(sub(b, first)))[0];
  const to: Vec3 =
    sides === 6 && beside
      ? [(first[0] + beside[0]) / 2, (first[1] + beside[1]) / 2, (first[2] + beside[2]) / 2]
      : far;
  return { c, up: unit(sub(to, c)) };
}

function numbered(found: readonly Omit<Side, 'num'>[], sides: DieSides): Side[] {
  const order = new Map<number, number>();
  const left = new Set(found.keys());
  let low = 1;
  while (left.size) {
    const a = [...left][Math.floor(left.size / 3)] ?? 0;
    left.delete(a);
    const across = [...left].find((q) => {
      const [x, y] = [found[q], found[a]];
      return x && y && dot(x.n, y.n) < -0.99;
    });
    order.set(a, low);
    if (across !== undefined) {
      left.delete(across);
      order.set(across, sides + 1 - low);
    }
    low += 1;
  }
  return found.map((side, i) => ({ ...side, num: order.get(i) ?? 1 }));
}

const column = (m: Mat3, i: 0 | 1 | 2): Vec3 => [m[0][i], m[1][i], m[2][i]];
export const times = (a: Mat3, b: Mat3): Mat3 => {
  const row = (r: Vec3): Vec3 => [dot(r, column(b, 0)), dot(r, column(b, 1)), dot(r, column(b, 2))];
  return [row(a[0]), row(a[1]), row(a[2])];
};
export function spin(axis: Vec3, a: number): Mat3 {
  const [x, y, z] = unit(axis);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

/** The die at rest with `value` towards the eye. */
export function rest(sides: DieSides, value: number): Mat3 {
  const faces = solid(sides);
  const side = faces.find((x) => x.num === value) ?? faces[0];
  if (!side) return spin([1, 0, 0], 0);
  return times(spin([1, 0.28, 0], 0.3), [cross(side.up, side.n), side.up, side.n]);
}
