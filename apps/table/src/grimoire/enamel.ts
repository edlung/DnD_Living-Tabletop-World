import type { Palette } from '../player/dice3d/faces.ts';
import type { Rgb } from './dress.ts';

/**
 * The enamel of a book's thrown dice. A die that flies over the page or the phone is the die that
 * lay in the tray, so its colour is read from that die's own picture (`look.ts` `die`).
 */
const hex = (c: Rgb, alpha = ''): string =>
  `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}${alpha}`;
const mix = (a: Rgb, b: Rgb, k: number): Rgb =>
  [0, 1, 2].map((i) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * k) as unknown as Rgb;

const HUES = 12;
/** The hues of gilt: a book's dice are edged with it whatever their glass is. */
const GILT = [1, 2];
/**
 * The colour of a picture's own glass: of its hues the one that covers most. Gilt counts for less
 * than it covers; pale glints and black lines, which have no hue to speak of, for nothing.
 */
export function glassOf(pixels: Uint8ClampedArray): Rgb | null {
  const bins = Array.from({ length: HUES }, () => ({
    sum: [0, 0, 0] as [number, number, number],
    all: 0,
  }));
  for (let i = 0; i < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = pixels.subarray(i, i + 4);
    const most = Math.max(r, g, b);
    const span = most - Math.min(r, g, b);
    if (!span || !a) continue;
    const hue =
      most === r ? ((g - b) / span + 6) % 6 : most === g ? (b - r) / span + 2 : (r - g) / span + 4;
    const at = Math.floor(((hue / 6) * HUES + 0.5) % HUES);
    const bin = bins[at];
    if (!bin || span / most < 0.12) continue;
    const weight = (a / 255) * Math.sqrt(most / 255) * (GILT.includes(at) ? 0.4 : 1);
    bin.sum[0] += r * weight;
    bin.sum[1] += g * weight;
    bin.sum[2] += b * weight;
    bin.all += weight;
  }
  const best = bins.reduce((x, y) => (y.all > x.all ? y : x));
  if (best.all <= 0.5) return null;
  const [r, g, b] = best.sum;
  return [r / best.all, g / best.all, b / best.all];
}

export async function glassIn(src: string): Promise<Rgb | null> {
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, 48, 48);
    return glassOf(ctx.getImageData(0, 0, 48, 48).data);
  } catch {
    return null;
  }
}

/**
 * Under the throw's warm lamp a dull colour turns brown and mauve turns red: the colour is laid on
 * brighter and a little colder than it was painted.
 */
function vivid(c: Rgb): Rgb {
  const grey = (c[0] + c[1] + c[2]) / 3;
  const lamp = [0.9, 0.98, 1.36];
  const more = c.map((x, i) => Math.max(0, grey + (x - grey) * 1.55) * (lamp[i] ?? 1));
  const lift = Math.max(1, 138 / Math.max(...more, 1));
  return more.map((x) => Math.min(255, x * lift)) as unknown as Rgb;
}

export function enamel(picture: Rgb, dark: Rgb): Palette {
  const glass = vivid(picture);
  const stone = {
    tint: hex(glass),
    base: hex(mix(glass, [10, 8, 9], 0.6)),
    glaze: [
      hex(mix(glass, [255, 255, 255], 0.35), '78'),
      hex(glass, '42'),
      hex(mix(glass, [0, 0, 0], 0.8), '66'),
    ],
  } as const;
  return { numbers: stone, pips: stone, backdrop: [hex(dark, '78'), hex(dark, 'e0')] };
}
