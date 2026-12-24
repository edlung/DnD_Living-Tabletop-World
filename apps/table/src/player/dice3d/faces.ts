import type { Solid } from '@ltw/dice';
import lapisUrl from './art/item-d20-face.webp?url';
import emeraldUrl from './art/item-d6-face.webp?url';

/**
 * Astra's painted dice (`docs/design/lighthouse-shelf/dice-3d/faces.js`, commit f3c05a2e), carried
 * to every die of the player's card: enamel cut from the painted stone, a glaze, a gold rim, small
 * stars at the corners, gold numerals (pips on a d6). The Lighthouse keeps Astra's lapis and
 * emerald exactly; another campaign tints the same enamel to its own colours.
 */
const SIZE = 256;
const SPOTS = ['5', '19', '159', '1379', '13579', '134679'];

export interface Enamel {
  /** A colour laid over the stone's light and shade (null: the stone as painted). */
  readonly tint: string | null;
  readonly base: string;
  readonly glaze: readonly [string, string, string];
}

export interface Palette {
  readonly numbers: Enamel;
  readonly pips: Enamel;
  /** The dimmed light behind a throw, from its centre to its edge. */
  readonly backdrop: readonly [string, string];
}

const LAPIS: Enamel = {
  tint: null,
  base: '#0b365f',
  glaze: ['#5197c45e', '#0c223614', '#03151b5c'],
};
const EMERALD: Enamel = {
  tint: null,
  base: '#0b533e',
  glaze: ['#61bca154', '#0c223614', '#03151b5c'],
};
const ASTRA: Palette = { numbers: LAPIS, pips: EMERALD, backdrop: ['#0a181e68', '#060f18d9'] };

const PALETTES: Readonly<Record<string, Palette>> = {
  lighthouse: ASTRA,
  // Dark fantasy: marrow-red stone and smoked bone, the same gold.
  'marrow-crown': {
    numbers: { tint: '#7a1d17', base: '#3a0d0a', glaze: ['#c4645a4a', '#2a0a0814', '#14050466'] },
    pips: { tint: '#8c6a3a', base: '#3d2a14', glaze: ['#e6c8904a', '#2a1a0a14', '#140a0466'] },
    backdrop: ['#1a0d0868', '#0d0605d9'],
  },
};

/** The dice of a page that dresses every book in its own colours (`grimoire/dress.ts`). */
let worn: Palette | null = null;
export function wearDice(palette: Palette | null): void {
  worn = palette;
}

export const paletteOf = (campaign: string): Palette => worn ?? PALETTES[campaign] ?? ASTRA;

const stones = new Map<string, Promise<HTMLImageElement | null>>();
function stone(url: string): Promise<HTMLImageElement | null> {
  let image = stones.get(url);
  if (!image) {
    const element = new Image();
    element.src = url;
    image = element
      .decode()
      .then(() => element)
      .catch(() => null);
    stones.set(url, image);
  }
  return image;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 ? radius * 0.22 : radius;
    const xx = x + Math.cos(a) * r;
    const yy = y + Math.sin(a) * r;
    if (i) ctx.lineTo(xx, yy);
    else ctx.moveTo(xx, yy);
  }
  ctx.closePath();
  ctx.fill();
}

function pip(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const fill = ctx.createRadialGradient(x - 4, y - 6, 1, x, y, 14);
  fill.addColorStop(0, '#fff7bd');
  fill.addColorStop(0.42, '#f1be58');
  fill.addColorStop(0.85, '#b17b2c');
  fill.addColorStop(1, '#6a431a');
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#f6d488';
  ctx.stroke();
}

/** Astra's gold numeral: a dark outline under a pale-to-amber gold. */
function numeral(ctx: CanvasRenderingContext2D, text: string, size: number): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${String(size)}px Georgia, serif`;
  const gold = ctx.createLinearGradient(0, -size * 0.4, 0, size * 0.37);
  gold.addColorStop(0, '#fff7d5');
  gold.addColorStop(0.62, '#ffe3a0');
  gold.addColorStop(1, '#d8a343');
  ctx.lineWidth = Math.max(3, size * 0.064);
  ctx.strokeStyle = '#261c1b';
  ctx.fillStyle = gold;
  ctx.strokeText(text, 0, size * 0.04);
  ctx.fillText(text, 0, size * 0.04);
  if (text === '6' || text === '9') ctx.fillRect(-size * 0.19, size * 0.44, size * 0.38, 3);
}

/** Numeral sizes per die (px on a 256 px face); a d20 keeps Astra's 78. */
const FONT: Readonly<Record<string, number>> = { d4: 46, d8: 88, d10: 80, d12: 66, d20: 78 };
/** Kites and narrow triangles read toward their wide end (the product's offsets). */
const SHIFT: Readonly<Record<string, number>> = { d8: 10, d10: 13 };

export interface FaceSpec {
  readonly solid: Solid;
  readonly cornerUvs: readonly (readonly [number, number][])[];
  /** The label of each slot (a face, or for a d4 a corner), after the throw's one swap. */
  readonly labels: readonly number[];
  /** A percentile die's tens: "00"–"90". */
  readonly tens: boolean;
  readonly palette: Palette;
}

export async function faceCanvases(spec: FaceSpec): Promise<HTMLCanvasElement[]> {
  const kind = spec.solid.kind;
  const pips = kind === 'd6';
  const enamel = pips ? spec.palette.pips : spec.palette.numbers;
  const image = await stone(pips ? emeraldUrl : lapisUrl);
  // Only the enamel of the blank front face, in its source bitmap (Astra's crops).
  const crop = pips ? [0.15, 0.37, 0.43, 0.42] : [0.423, 0.387, 0.15, 0.14];
  return spec.solid.faces.map((face, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    ctx.fillStyle = enamel.base;
    ctx.fillRect(0, 0, SIZE, SIZE);
    if (image) {
      const [x, y, w, h] = crop.map((n, i) => n * (i % 2 ? image.height : image.width)) as [
        number,
        number,
        number,
        number,
      ];
      ctx.drawImage(image, x, y, w, h, 0, 0, SIZE, SIZE);
    }
    if (enamel.tint) {
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = enamel.tint;
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.globalCompositeOperation = 'source-over';
    }
    const glaze = ctx.createLinearGradient(0, 0, SIZE, SIZE);
    glaze.addColorStop(0, enamel.glaze[0]);
    glaze.addColorStop(0.5, enamel.glaze[1]);
    glaze.addColorStop(1, enamel.glaze[2]);
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, SIZE, SIZE);
    const corners = (spec.cornerUvs[index] ?? []).map(
      ([u, v]) => [(u - 0.5) * SIZE, (0.5 - v) * SIZE] as const,
    );
    ctx.translate(SIZE / 2, SIZE / 2);
    ctx.strokeStyle = '#d6ad60';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    corners.forEach(([x, y], i) => {
      if (i) ctx.lineTo(x * 0.91, y * 0.91);
      else ctx.moveTo(x * 0.91, y * 0.91);
    });
    ctx.closePath();
    ctx.stroke();
    if (kind === 'd20') {
      ctx.save();
      ctx.strokeStyle = '#c5964aaf';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-52, -65);
      ctx.bezierCurveTo(-2, -52, 40, -34, 66, 8);
      ctx.moveTo(-52, 63);
      ctx.bezierCurveTo(5, 49, 50, 25, 65, -9);
      ctx.stroke();
      ctx.fillStyle = '#eed690';
      for (const [x, y, r] of [
        [-40, -60, 3],
        [46, -20, 3],
        [-34, 55, 2],
        [48, 23, 3],
      ] as const)
        star(ctx, x, y, r);
      ctx.restore();
    }
    ctx.fillStyle = '#f1d38e';
    if (kind !== 'd4') {
      for (const [x, y] of corners) star(ctx, x * 0.76, y * 0.76, kind === 'd20' ? 6 : 5);
    }
    if (pips) {
      const [a, b] = corners;
      if (a && b) ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
      for (const spot of SPOTS[(spec.labels[index] ?? 1) - 1] ?? '') {
        const cell = Number(spot) - 1;
        pip(ctx, ((cell % 3) - 1) * 42, (Math.floor(cell / 3) - 1) * 42);
      }
    } else if (spec.solid.vertexLabels) {
      // A d4: each corner's number near it, upright when that corner points up.
      face.forEach((vertex, k) => {
        const [x, y] = corners[k] ?? [0, 0];
        ctx.save();
        ctx.translate(x * 0.55, y * 0.55);
        ctx.rotate(Math.atan2(x, -y));
        numeral(ctx, String(spec.labels[vertex] ?? ''), FONT['d4'] ?? 46);
        ctx.restore();
      });
    } else {
      const label = spec.labels[index] ?? 0;
      const text = spec.tens ? `${String(label)}0`.padStart(2, '0') : String(label);
      if (kind === 'd20') ctx.rotate(Math.PI / 2);
      else ctx.translate(0, SHIFT[kind] ?? 0);
      numeral(ctx, text, spec.tens ? 60 : (FONT[kind] ?? 78));
    }
    return canvas;
  });
}
