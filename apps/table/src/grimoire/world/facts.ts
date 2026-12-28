import type { Vec3 } from './vec.ts';

/**
 * What the light has to know of a picture, read from a small copy of it once: the colour it would
 * throw on the wood, where its base stands, and where its own flames or lamps are.
 */
export interface Facts {
  /** The light it gives, 0 to 1: its bright places weigh more than its dark ones. */
  readonly light: Vec3;
  /** The ends of what it stands on, as shares of its width. */
  readonly foot: readonly [number, number];
  /** Its flames: from the left, from the foot (shares), and how large (a share of its height). */
  readonly lamps: readonly Vec3[];
  /** How much of it is bare, 0 to 1: a thing cut out of its ground has nothing painted round it. */
  readonly bare: number;
}
export const PLAIN_FACTS: Facts = {
  light: [0.3, 0.28, 0.26],
  foot: [0.2, 0.8],
  lamps: [],
  bare: 0,
};
/** The small copy's height. */
const HIGH = 96;
const MOST_LAMPS = 6;

/** `data` is a picture's points, four numbers each, from the top left. */
export function factsOf(data: Uint8ClampedArray, w: number, h: number): Facts {
  const at = (i: number): number => data[i] ?? 0;
  const sum = [0, 0, 0];
  let all = 0;
  let bare = 0;
  const bright = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const [r, g, b, a] = [at(i * 4), at(i * 4 + 1), at(i * 4 + 2), at(i * 4 + 3)];
    if (a < 128) {
      bare += 1;
      continue;
    }
    const lit = (r * 0.3 + g * 0.55 + b * 0.15) / 255;
    const k = 0.05 + lit * lit;
    sum[0] = (sum[0] ?? 0) + r * k;
    sum[1] = (sum[1] ?? 0) + g * k;
    sum[2] = (sum[2] ?? 0) + b * k;
    all += k;
    // A flame is bright and not blue; the white of a sail or of bone is no lamp.
    if (lit > 0.74 && r > 215 && r - b > 26) bright[i] = 1;
  }
  const light: Vec3 = all
    ? [(sum[0] ?? 0) / all / 255, (sum[1] ?? 0) / all / 255, (sum[2] ?? 0) / all / 255]
    : PLAIN_FACTS.light;
  return { light, foot: footOf(at, w, h), lamps: lampsOf(bright, w, h), bare: bare / (w * h) };
}

/** The widest row among the lowest ones that hold anything: the base's rim. */
function footOf(at: (i: number) => number, w: number, h: number): readonly [number, number] {
  const solid = (x: number, y: number): boolean => at((y * w + x) * 4 + 3) > 128;
  let low = h - 1;
  while (low > 0 && !Array.from({ length: w }, (_, x) => solid(x, low)).some(Boolean)) low -= 1;
  let best: readonly [number, number] = [0.2, 0.8];
  let wide = 0;
  for (let y = low; y > low - h * 0.12 && y >= 0; y -= 1) {
    let [from, to] = [w, -1];
    for (let x = 0; x < w; x += 1)
      if (solid(x, y)) {
        from = Math.min(from, x);
        to = Math.max(to, x);
      }
    if (to - from + 1 > wide) {
      wide = to - from + 1;
      best = [from / w, (to + 1) / w];
    }
  }
  return best;
}

/** Bright points that touch are one flame; the largest few are kept. */
function lampsOf(bright: Uint8Array, w: number, h: number): Vec3[] {
  const seen = new Uint8Array(w * h);
  const found: { n: number; x: number; y: number }[] = [];
  for (let start = 0; start < w * h; start += 1) {
    if (!bright[start] || seen[start]) continue;
    const queue = [start];
    seen[start] = 1;
    let [n, sx, sy] = [0, 0, 0];
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
      const [x, y] = [i % w, Math.floor(i / w)];
      n += 1;
      sx += x;
      sy += y;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const [nx, ny] = [x + dx, y + dy];
        const next = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[next] || !bright[next]) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    // What shines at its foot is a gilded rim, not a flame.
    if (n >= 3 && sy / n < h * 0.7) found.push({ n, x: sx / n, y: sy / n });
  }
  return found
    .sort((a, b) => b.n - a.n)
    .slice(0, MOST_LAMPS)
    .map(({ n, x, y }): Vec3 => [(x + 0.5) / w, 1 - (y + 0.5) / h, Math.sqrt(n) / h]);
}

/** Reads a loaded picture; a picture that may not be read (another site's) has plain facts. */
export function readFacts(image: HTMLImageElement): Facts {
  const shape = image.naturalWidth / Math.max(1, image.naturalHeight);
  const w = Math.max(8, Math.min(192, Math.round(HIGH * shape)));
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = HIGH;
    const x = canvas.getContext('2d', { willReadFrequently: true });
    if (!x) return PLAIN_FACTS;
    x.drawImage(image, 0, 0, w, HIGH);
    return factsOf(x.getImageData(0, 0, w, HIGH).data, w, HIGH);
  } catch {
    return PLAIN_FACTS;
  }
}
