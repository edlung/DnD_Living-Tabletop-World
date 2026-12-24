import { describe, expect, it } from 'vitest';

import { contrast, diceOf, dye, PALE, readable, rgb } from './dress.ts';
import { DRESSES } from './looks/dresses.ts';

const apply = (m: number[], c: readonly number[]): number[] =>
  [0, 1, 2].map((row) =>
    Math.round([0, 1, 2].reduce((sum, i) => sum + (m[row * 5 + i] ?? 0) * (c[i] ?? 0), 0)),
  );

describe('a campaign’s dress', () => {
  it('turns the painted red wax into its own colour and leaves the light on it', () => {
    const m = dye(rgb('#1f6d78'));
    expect(apply(m, [122, 22, 18])).toEqual([0x1f, 0x6d, 0x78]);
    expect(apply(m, [236, 222, 194])).toEqual([236, 222, 194]);
  });

  it('gives the numbers of the falling dice a colour apart from their glass', () => {
    const shine = ([r, g, b]: readonly number[]) =>
      0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0) + 0.05;
    for (const id of Object.keys(DRESSES))
      for (const [tone, [glass, number]] of Object.entries(
        diceOf({ id, accent: '#c9a24a' })?.paint ?? {},
      )) {
        const [a, b] = [shine(glass), shine(number)];
        expect(Math.max(a, b) / Math.min(a, b), `${id} ${tone}`).toBeGreaterThanOrEqual(4);
      }
  });

  it('keeps every campaign’s ink readable on its paper', () => {
    for (const [id, dress] of Object.entries(DRESSES)) {
      const ink = readable(rgb(dress.wax), [207, 195, 164], 5.2);
      expect(contrast(ink, [207, 195, 164]), id).toBeGreaterThanOrEqual(5.2);
      expect(contrast(readable(rgb(dress.wax), PALE, 4.7), PALE), id).toBeGreaterThanOrEqual(4.7);
    }
  });
});
