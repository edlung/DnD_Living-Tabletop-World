import type { Campaign } from '../data.ts';
import { wearDice } from '../player/dice3d/faces.ts';
import { wornBy } from '../story/worn.ts';
import { enamel, glassIn } from './enamel.ts';
import { DRESSES } from './looks/dresses.ts';
import type { DressData, Face } from './looks/types.ts';
import type { DiceDress } from './world/dice.ts';
import type { Vec3 } from './world/vec.ts';

/**
 * What a campaign's grimoire, table and phone are made of. The construction is one for every book;
 * the binding, the paper, the wax, the letters, the light and the air are each book's own (the
 * owner, 2026-12-23). The gothic dress is the one the styles are written in (`styles/base.css`);
 * another book changes its named colours and materials here.
 */

/** Lamps are candles in a gothic book and glass in the others: their light is less red. */
const LAMPS: Readonly<Record<Face, Vec3>> = {
  gothic: [1, 0.76, 0.5],
  tale: [1, 0.86, 0.68],
  legend: [1, 0.84, 0.64],
  classic: [1, 0.79, 0.55],
  print: [1, 0.8, 0.56],
  machine: [1, 0.78, 0.52],
};
export const lampOf = (dress: DressData): Vec3 => dress.warm ?? LAMPS[dress.face];

export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c: Rgb): string => c.map((x) => String(Math.round(x))).join(', ');
const toward = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const light = (c: Rgb): number => {
  const [r, g, b] = c.map((x) => {
    const s = x / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: Rgb, b: Rgb): number => {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** The colour pulled towards black or white until it can be read on the ground. */
export function readable(c: Rgb, ground: Rgb, least: number): Rgb {
  const goal: Rgb = light(ground) > 0.2 ? [0, 0, 0] : [255, 255, 255];
  for (let k = 0; k < 1; k += 0.04) {
    const got = toward(c, goal, k);
    if (contrast(got, ground) >= least) return got;
  }
  return goal;
}

/** The darkest place of a book's paper a word can stand on. */
export const PAPER: Rgb = [207, 195, 164];
/** …and at the head of a page, beside the metal of its corners. */
const CORNER: Rgb = [176, 164, 136];
/** The words on wax and leather. */
export const PALE: Rgb = [246, 231, 196];
const LEATHER: Rgb = [26, 16, 14];
/** The lightest cloth a name is tooled into in gold; on paler covers it is in ink. */
const CLOTH: Rgb = [88, 66, 48];
export const tooled = (accent: string): string => `rgb(${css(readable(rgb(accent), CLOTH, 5.4))})`;
const RED: Rgb = [122, 22, 18];
const CREAM: Rgb = [236, 222, 194];
const SLATE: Rgb = [60, 72, 84];

/**
 * The matrix that turns the red of the painted wax into another colour and leaves cream and grey as
 * they are, so the light on a seal stays where the painter put it.
 */
export function dye(wax: Rgb): number[] {
  const [a, b, c] = [RED, CREAM, SLATE];
  const det =
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    b[0] * (a[1] * c[2] - a[2] * c[1]) +
    c[0] * (a[1] * b[2] - a[2] * b[1]);
  // The rows of the inverse of [red, cream, slate].
  const inv = [
    [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]],
    [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]],
    [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  ].map((row) => row.map((x) => x / det));
  const out = [wax, CREAM, SLATE];
  return [0, 1, 2].flatMap((row) => [
    ...[0, 1, 2].map((col) =>
      [0, 1, 2].reduce((sum, i) => sum + (out[i]?.[row] ?? 0) * (inv[i]?.[col] ?? 0), 0),
    ),
    0,
    0,
  ]);
}

export const dressOf = (campaign: { readonly id: string }): DressData | null =>
  DRESSES[wornBy(campaign.id)] ?? null;

const FACES: Readonly<Record<Face, string>> = {
  gothic: "'LTW Gotik', 'UnifrakturCook', 'Old Standard TT', serif",
  tale: "'Kurale', 'Old Standard TT', serif",
  legend: "'Forum', 'Old Standard TT', serif",
  classic: "'Philosopher', 'Old Standard TT', serif",
  print: "'Oranienbaum', 'Old Standard TT', serif",
  machine: "'Jura', 'Old Standard TT', sans-serif",
};
export const faceOf = (campaign: { readonly id: string }): string =>
  FACES[dressOf(campaign)?.face ?? 'gothic'];

/** A colour as light: what the glass of the dice is mixed in. */
const lit = (c: Rgb, k = 1): Vec3 => {
  const [r, g, b] = c.map((x) => (x / 255) ** 2.2 * k) as [number, number, number];
  return [r, g, b];
};
/** The dice that fall on this campaign's table; null for the gothic ones. */
export function diceOf(campaign: Pick<Campaign, 'id' | 'accent'>): DiceDress | null {
  const data = dressOf(campaign);
  if (!data) return null;
  const wax = rgb(data.wax);
  const deep = readable(wax, PALE, 4.7);
  const gold = lit(readable(rgb(campaign.accent), LEATHER, 7));
  const bone: Vec3 = [0.62, 0.55, 0.44];
  return {
    font: FACES[data.face],
    lamp: lampOf(data),
    paint: {
      bone: [bone, lit(readable(wax, PAPER, 7), 0.8)],
      blood: [lit(deep, 1.3), [0.95, 0.85, 0.66]],
      night: [lit(toward(wax, [16, 14, 18], 0.5)), gold],
      gold: [[0.72, 0.5, 0.18], lit(toward(wax, [14, 11, 12], 0.8))],
    },
  };
}

/** The cloth, the paper and the lining a page of this book is laid on. */
export function cloths(campaign: Pick<Campaign, 'id' | 'materials'>): string[] {
  const own = ['paper', 'cover', 'ornament'].flatMap((name) => campaign.materials[name] ?? []);
  const gothic = ['page', 'leather', 'velvet'].map((name) => `grimoire/art/${name}.webp`);
  return (dressOf(campaign) && own.length ? own : gothic).map(
    (path) => new URL(path, document.baseURI).href,
  );
}

const FILTER = 'wax-dye';
/** Puts the campaign's dress on the page; the returned function takes it off. */
export function wear(
  campaign: Pick<Campaign, 'id' | 'accent' | 'materials'> & Partial<Pick<Campaign, 'ui'>>,
): () => void {
  const root = document.documentElement;
  const data = dressOf(campaign);
  const set = new Map<string, string>();
  const at = (name: string) => {
    const path = campaign.materials[name];
    return path ? `url("${new URL(path, document.baseURI).href}")` : null;
  };
  // The dice of every book lie in its own painted tray.
  const tray = at('tray');
  if (tray) set.set('--a-tray', tray);
  if (data) {
    const d20 = campaign.ui?.['dice-d20'];
    if (d20) set.set('--a-d20', `url("${new URL(d20, document.baseURI).href}")`);
    const wax = rgb(data.wax);
    const ink = readable(wax, PAPER, 5.2);
    const gold = readable(rgb(campaign.accent), LEATHER, 7);
    set.set('--wax', data.wax);
    set.set('--wax-rgb', css(wax));
    // Pale words stand on this one.
    const ground = css(readable(wax, PALE, 4.7));
    set.set('--ground', `rgb(${ground})`);
    set.set('--ground-rgb', ground);
    set.set('--red', `rgb(${css(ink)})`);
    set.set('--red-rgb', css(ink));
    set.set('--red-2', `rgb(${css(readable(wax, CORNER, 5.2))})`);
    set.set('--blood', `rgb(${css(toward(wax, [255, 255, 255], 0.08))})`);
    set.set('--gold', `rgb(${css(gold)})`);
    set.set('--flame', `rgb(${css(gold)})`);
    const [cloth, deep, dark] = [0.42, 0.68, 0.86].map((k) => toward(wax, [14, 11, 12], k));
    set.set('--cloth', `rgb(${css(cloth ?? wax)})`);
    set.set('--cloth-2', `rgb(${css(deep ?? wax)})`);
    set.set('--dark', `rgb(${css(dark ?? wax)})`);
    set.set('--dark-rgb', css(toward(wax, [12, 9, 9], 0.88)));
    set.set('--dye', `url(#${FILTER})`);
    set.set('--lamp-rgb', css(lampOf(data).map((x) => x * 255) as unknown as Rgb));
    set.set('--got', FACES[data.face]);
    for (const [name, material] of [
      ['--a-page', 'paper'],
      ['--a-leather', 'cover'],
      ['--a-velvet', 'cover'],
      ['--endpaper', 'ornament'],
      ['--emblem', 'part-scene'],
      ['--emblem-2', 'part-world'],
    ] as const) {
      const url = at(material);
      if (url) set.set(name, url);
    }
  }
  for (const [name, value] of set) root.style.setProperty(name, value);
  // The thrown die is the one that lay in the tray: the wax's colour until its picture was read.
  const night: Rgb = data ? toward(rgb(data.wax), [12, 9, 9], 0.88) : [15, 9, 9];
  let off = false;
  wearDice(enamel(data ? rgb(data.wax) : RED, night));
  const die = data ? campaign.ui?.['dice-d20'] : null;
  if (die)
    void glassIn(new URL(die, document.baseURI).href).then((glass) => {
      if (glass && !off) wearDice(enamel(glass, night));
    });
  root.dataset['face'] = data?.face ?? 'gothic';
  root.dataset['dress'] = data ? 'own' : 'gothic';
  const svg = document.createElement('div');
  if (data) {
    svg.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${FILTER}" color-interpolation-filters="sRGB"><feColorMatrix values="${[...dye(rgb(data.wax)).map((x) => x.toFixed(4)), 0, 0, 0, 1, 0].join(' ')}"/></filter></svg>`;
    document.body.append(svg);
  }
  return () => {
    off = true;
    wearDice(null);
    for (const name of set.keys()) root.style.removeProperty(name);
    delete root.dataset['face'];
    delete root.dataset['dress'];
    svg.remove();
  };
}
