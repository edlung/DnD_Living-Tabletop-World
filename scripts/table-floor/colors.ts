/**
 * Colours for the client's older screens (offline Stage 1620, ADR 0100): what a `color-mix()` is
 * replaced by where a browser has none. A mix of two written colours is worked out here; a mix
 * with a custom property cannot be, so it becomes that property's colour at the mix's share
 * (`rgba(var(--accent-rgb), 0.35)`, the property's twin of three numbers) when mixed with
 * `transparent`, and the heavier of the two colours otherwise.
 */
export interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const NAMED: Readonly<Record<string, Rgba>> = {
  white: { r: 255, g: 255, b: 255, a: 1 },
  black: { r: 0, g: 0, b: 0, a: 1 },
  transparent: { r: 0, g: 0, b: 0, a: 0 },
};

const number = (text: string, whole: number): number | null => {
  const match = /^(-?\d*\.?\d+)(%?)$/.exec(text.trim());
  if (!match) return null;
  return match[2] ? (Number(match[1]) / 100) * whole : Number(match[1]);
};

/** A colour written out in full — hex, `white`, `black`, `transparent`, `rgb()` of numbers — or null. */
export function staticColor(text: string): Rgba | null {
  const value = text.trim().toLowerCase();
  const named = NAMED[value];
  if (named) return named;
  const hex = /^#([0-9a-f]{3,8})$/.exec(value)?.[1];
  if (hex && [3, 4, 6, 8].includes(hex.length)) {
    const full = hex.length < 6 ? hex.replace(/./g, '$&$&') : hex;
    const at = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return { r: at(0), g: at(2), b: at(4), a: full.length === 8 ? at(6) / 255 : 1 };
  }
  const call = /^rgba?\((.*)\)$/.exec(value)?.[1];
  if (call === undefined || call.includes('var(')) return null;
  const [colours = '', alpha] = call.includes('/') ? call.split('/') : [call];
  const parts = colours.split(/[\s,]+/).filter(Boolean);
  const last = alpha ?? (parts.length === 4 ? parts.pop() : undefined);
  const [r, g, b] = parts.map((part) => number(part, 255));
  const a = last === undefined ? 1 : number(last, 1);
  if (parts.length !== 3 || a === null) return null;
  if (r === undefined || g === undefined || b === undefined) return null;
  if (r === null || g === null || b === null) return null;
  return { r, g, b, a };
}

const round = (n: number): number => Math.round(Math.min(255, Math.max(0, n)));
const share = (n: number): string => String(Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000);

/** `r, g, b`: what a custom property's twin holds. */
export const triple = (c: Rgba): string =>
  `${String(round(c.r))}, ${String(round(c.g))}, ${String(round(c.b))}`;

/** A colour in the form every browser reads. */
export const legacy = (c: Rgba): string =>
  c.a >= 0.9995 ? `rgb(${triple(c)})` : `rgba(${triple(c)}, ${share(c.a)})`;

/** Splits at commas (or blanks) that stand outside every bracket. */
export function splitTop(text: string, by: 'comma' | 'blank'): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    const cut = depth === 0 && (by === 'comma' ? char === ',' : /\s/.test(char));
    if (cut) {
      if (current.trim()) out.push(current.trim());
      current = '';
    } else current += char;
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

const VAR = /^var\(\s*--([\w-]+)\s*(?:,\s*(.+))?\)$/;

interface Side {
  readonly colour: string;
  /** Its share of the mix in percent; NaN when written as a calculation. */
  readonly weight: number | undefined;
}

function side(text: string): Side {
  const tokens = splitTop(text, 'blank');
  const at = tokens.findIndex((token) => /%\)?$/.test(token) && !token.startsWith('rgb'));
  if (at < 0) return { colour: tokens.join(' '), weight: undefined };
  const token = tokens[at] ?? '';
  const weight = /^\d*\.?\d+%$/.test(token) ? Number(token.slice(0, -1)) : Number.NaN;
  return { colour: tokens.filter((_, i) => i !== at).join(' '), weight };
}

/**
 * What stands in for `color-mix(<inner>)`; null when the mix is not one this reads (the
 * declaration is then left as it is). `twins` names the custom properties that have a twin of
 * three numbers (`--x-rgb`).
 */
export function mixFallback(inner: string, twins: ReadonlySet<string>): string | null {
  const parts = splitTop(inner, 'comma');
  if (parts.length !== 3 || !/^in\s+srgb$/.test(parts[0] ?? '')) return null;
  const a = side(parts[1] ?? '');
  const b = side(parts[2] ?? '');
  // A share that is a calculation cannot be known here: the first colour stands for the mix.
  if (Number.isNaN(a.weight) || Number.isNaN(b.weight)) return a.colour;
  const wa = a.weight ?? (b.weight === undefined ? 50 : 100 - b.weight);
  const wb = b.weight ?? 100 - wa;
  const sum = wa + wb;
  if (sum <= 0) return null;
  const pa = wa / sum;
  const pb = wb / sum;
  const fade = Math.min(1, sum / 100);
  const ca = staticColor(a.colour);
  const cb = staticColor(b.colour);
  if (ca && cb) {
    const alpha = ca.a * pa + cb.a * pb;
    if (alpha <= 0) return 'transparent';
    const mix = (x: number, y: number) => (x * ca.a * pa + y * cb.a * pb) / alpha;
    return legacy({ r: mix(ca.r, cb.r), g: mix(ca.g, cb.g), b: mix(ca.b, cb.b), a: alpha * fade });
  }
  const clear = ca?.a === 0 ? 'a' : cb?.a === 0 ? 'b' : null;
  if (clear) {
    const kept = clear === 'a' ? b.colour : a.colour;
    const part = (clear === 'a' ? pb : pa) * fade;
    const named = VAR.exec(kept);
    const spare = named?.[2] ? staticColor(named[2]) : null;
    if (named && twins.has(named[1] ?? ''))
      return `rgba(var(--${named[1] ?? ''}-rgb${spare ? `, ${triple(spare)}` : ''}), ${share(part)})`;
    return part >= 0.5 ? kept : 'transparent';
  }
  return pa >= pb ? a.colour : b.colour;
}

/** Every `color-mix()` of a value replaced, the innermost first; null when one of them is not read. */
export function withoutMixes(value: string, twins: ReadonlySet<string>): string | null {
  let out = value;
  for (;;) {
    const start = out.lastIndexOf('color-mix(');
    if (start < 0) return out;
    let depth = 0;
    let end = -1;
    for (let i = start + 'color-mix'.length; i < out.length; i += 1) {
      if (out[i] === '(') depth += 1;
      if (out[i] === ')' && (depth -= 1) === 0) {
        end = i;
        break;
      }
    }
    if (end < 0) return null;
    const fallback = mixFallback(out.slice(start + 'color-mix('.length, end), twins);
    if (fallback === null) return null;
    out = out.slice(0, start) + fallback + out.slice(end + 1);
  }
}

/**
 * The twin a custom property gets beside it: three numbers for a written colour, another
 * property's twin for an alias or a mix that falls back to one. Null for anything else.
 */
export function twinOf(value: string, twins: ReadonlySet<string>): string | null {
  const colour = staticColor(value);
  if (colour) return colour.a > 0 ? triple(colour) : null;
  const plain = (value.includes('color-mix(') ? withoutMixes(value, twins) : value)?.trim();
  if (plain === undefined) return null;
  const written = staticColor(plain);
  if (written) return written.a > 0 ? triple(written) : null;
  const named = VAR.exec(plain)?.[1] ?? /^rgba\(var\(--([\w-]+)-rgb/.exec(plain)?.[1];
  return named && twins.has(named) ? `var(--${named}-rgb)` : null;
}
