import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { legacy, mixFallback, staticColor, twinOf, withoutMixes } from './colors.ts';
import { conditionOf, cssFloor, floorValue, twinNames } from './css-floor.ts';

const twins = new Set(['accent', 'ink', 'danger']);
/** One blank between tokens and around braces, so a test reads as CSS and compares as text. */
const tidy = (css: string): string =>
  css
    .replace(/\s*([{}])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
const run = (css: string, names: ReadonlySet<string> = twins): string =>
  tidy(postcss([cssFloor({ twins: names })]).process(css, { from: undefined }).css);

describe('a written colour', () => {
  it('is read from hex, a name or rgb()', () => {
    expect(staticColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(staticColor('#060f18d9')).toMatchObject({ r: 6, g: 15, b: 24 });
    expect(staticColor('rgb(0 0 0 / 40%)')).toEqual({ r: 0, g: 0, b: 0, a: 0.4 });
    expect(staticColor('rgba(255, 250, 238, 0.5)')).toEqual({ r: 255, g: 250, b: 238, a: 0.5 });
    expect(staticColor('transparent')?.a).toBe(0);
    for (const not of ['var(--ink)', 'rgb(var(--x) / 1)', 'currentColor', '12px', '#12'])
      expect(staticColor(not)).toBeNull();
    expect(legacy({ r: 1, g: 2, b: 3, a: 1 })).toBe('rgb(1, 2, 3)');
  });
});

describe('what stands in for a colour mix', () => {
  it('is the property’s colour at the mix’s share when mixed with transparent', () => {
    expect(mixFallback('in srgb, var(--accent) 35%, transparent', twins)).toBe(
      'rgba(var(--accent-rgb), 0.35)',
    );
    expect(mixFallback('in srgb, transparent, var(--ink) 22%', twins)).toBe(
      'rgba(var(--ink-rgb), 0.22)',
    );
    expect(mixFallback('in srgb, var(--danger, #b4452f) 60%, transparent', twins)).toBe(
      'rgba(var(--danger-rgb, 180, 69, 47), 0.6)',
    );
    // A property without a twin: all or nothing.
    expect(mixFallback('in srgb, var(--speech) 70%, transparent', twins)).toBe('var(--speech)');
    expect(mixFallback('in srgb, var(--speech) 30%, transparent', twins)).toBe('transparent');
  });

  it('is worked out when both colours are written', () => {
    expect(mixFallback('in srgb, #000000 50%, white', twins)).toBe('rgb(128, 128, 128)');
    expect(mixFallback('in srgb, #ff0000 25%, transparent', twins)).toBe('rgba(255, 0, 0, 0.25)');
    expect(mixFallback('in srgb, white, black', twins)).toBe('rgb(128, 128, 128)');
  });

  it('is the heavier colour when a property is mixed with another colour', () => {
    expect(mixFallback('in srgb, var(--accent) 82%, white', twins)).toBe('var(--accent)');
    expect(mixFallback('in srgb, var(--paper-c) 30%, var(--accent))'.slice(0, -1), twins)).toBe(
      'var(--accent)',
    );
    expect(mixFallback('in srgb, var(--accent) 30%, rgb(0 0 0 / 40%)', twins)).toBe(
      'rgb(0 0 0 / 40%)',
    );
    expect(mixFallback('in srgb, var(--ok) calc(var(--hp) * 100%), var(--danger)', twins)).toBe(
      'var(--ok)',
    );
  });

  it('leaves alone a mix it does not read', () => {
    expect(mixFallback('in oklch, red, blue', twins)).toBeNull();
    expect(withoutMixes('color-mix(in srgb, red', twins)).toBeNull();
    expect(
      withoutMixes(
        '0 0 0 1px color-mix(in srgb, color-mix(in srgb, #000 50%, #fff) 50%, transparent)',
        twins,
      ),
    ).toBe('0 0 0 1px rgba(128, 128, 128, 0.5)');
  });
});

describe('a custom property’s twin', () => {
  it('is three numbers, or another property’s twin', () => {
    expect(twinOf('#2c1d14', twins)).toBe('44, 29, 20');
    expect(twinOf('var(--accent)', twins)).toBe('var(--accent-rgb)');
    expect(twinOf('color-mix(in srgb, var(--accent) 65%, #eadfc8)', twins)).toBe(
      'var(--accent-rgb)',
    );
    expect(twinOf('color-mix(in srgb, var(--ink) 22%, transparent)', twins)).toBe('var(--ink-rgb)');
    for (const none of ['12px', 'transparent', 'var(--speech)', 'url("x.webp")'])
      expect(twinOf(none, twins)).toBeNull();
  });

  it('is promised only to a property every stylesheet can give one', () => {
    const names = twinNames(
      [
        ':root { --ink: #2c1d14; --accent-ink: color-mix(in srgb, var(--accent) 34%, var(--ink)); --gap: 8px; --odd: #fff }',
        '.night { --ink: #eadfc8; --odd: var(--paper) }',
      ],
      ['accent'],
    );
    expect([...names].sort()).toEqual(['accent', 'accent-ink', 'ink']);
  });
});

describe('the floor under a stylesheet', () => {
  it('writes the readable value and keeps the written one for a browser that has the feature', () => {
    expect(
      run(
        '.x { color: red; border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent) }',
      ),
    ).toBe(
      '.x { color: red; border: 1px solid rgba(var(--accent-rgb), 0.35) } @supports (color: color-mix(in srgb, red, red)) { .x { border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent) } }',
    );
  });

  it('turns container units into the viewport’s and dvh into vh', () => {
    expect(run('.tv h1 { font-size: max(12px, 10cqh); width: 94cqw }')).toBe(
      tidy(
        '.tv h1 { font-size: max(12px, 10vh); width: 94vw } @supports (width: 1cqw) { .tv h1 { font-size: max(12px, 10cqh); width: 94cqw } }',
      ),
    );
    expect(run('.p { min-height: 100dvh; max-height: min(30svh, 260px) }')).toBe(
      tidy(
        '.p { min-height: 100vh; max-height: min(30vh, 260px) } @supports (height: 1dvh) { .p { min-height: 100dvh; max-height: min(30svh, 260px) } }',
      ),
    );
    expect(floorValue('0 0 0 0.3cqh color-mix(in srgb, var(--accent) 60%, black)', twins)).toBe(
      '0 0 0 0.3vh var(--accent)',
    );
    expect(conditionOf('0 0 0 0.3cqh color-mix(in srgb, var(--accent) 60%, black)')).toBe(
      '(color: color-mix(in srgb, red, red)) and (width: 1cqw)',
    );
  });

  it('stays inside its media query and leaves other rules alone', () => {
    expect(run('@media (max-width: 480px) { .x { gap: 2cqw } .y { gap: 2px } }')).toBe(
      tidy(
        '@media (max-width: 480px) { .x { gap: 2vw } @supports (width: 1cqw) { .x { gap: 2cqw } } .y { gap: 2px } }',
      ),
    );
    expect(run('.y { margin: 0 }')).toBe(tidy('.y { margin: 0 }'));
  });

  it('gives a colour its twin, once', () => {
    const once = run(
      ':root { --ink: #2c1d14; --gap: 8px; --accent-ink: color-mix(in srgb, var(--accent) 34%, var(--ink)); }',
      new Set(['accent', 'ink', 'accent-ink']),
    );
    expect(once).toBe(
      tidy(
        ':root { --ink: #2c1d14; --ink-rgb: 44, 29, 20; --gap: 8px; --accent-ink: var(--ink); --accent-ink-rgb: var(--ink-rgb); } @supports (color: color-mix(in srgb, red, red)) { :root { --accent-ink: color-mix(in srgb, var(--accent) 34%, var(--ink)); } }',
      ),
    );
  });

  it('writes an animation twice: readable, and as written', () => {
    expect(run('@keyframes here { 0% { box-shadow: 0 0 0 0.25cqh red } to { opacity: 0 } }')).toBe(
      tidy(
        '@keyframes here { 0% { box-shadow: 0 0 0 0.25vh red } to { opacity: 0 } } @supports (width: 1cqw) { @keyframes here { 0% { box-shadow: 0 0 0 0.25cqh red } to { opacity: 0 } } }',
      ),
    );
  });

  it('leaves a declaration it cannot rewrite as it was', () => {
    const odd = '.x { color: color-mix(in oklch, red, blue) }';
    expect(run(odd)).toBe(odd);
  });
});

describe('the client’s own stylesheets', () => {
  const folders = ['../../apps/table/src/styles/', '../../apps/table/src/grimoire/styles/'];
  const sheets = folders.flatMap((path) => {
    const folder = fileURLToPath(new URL(path, import.meta.url));
    return readdirSync(folder)
      .filter((name) => name.endsWith('.css'))
      .map((name) => readFileSync(`${folder}${name}`, 'utf8'));
  });
  const names = twinNames(sheets, ['accent']);

  it('have a twin for the colours they mix most', () => {
    for (const name of ['accent', 'red', 'dark', 'ink']) expect(names.has(name), name).toBe(true);
  });

  it('leave no modern value outside @supports', () => {
    for (const sheet of sheets) {
      const root = postcss([cssFloor({ twins: names })]).process(sheet, { from: undefined }).root;
      root.walkDecls((decl) => {
        if (!conditionOf(decl.value)) return;
        let guarded = false;
        for (let up = decl.parent; up; up = up.parent as typeof up)
          if (up.type === 'atrule' && (up as postcss.AtRule).name === 'supports') guarded = true;
        expect(guarded, `${decl.prop}: ${decl.value}`).toBe(true);
      });
    }
  });
});
