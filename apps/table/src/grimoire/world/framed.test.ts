import { describe, expect, it } from 'vitest';

import { breathed, framed } from './framed.ts';

const panel = { w: 7.4, h: 5.5, whole: [0.05, 0.85] } as const;
const SCENE = [1200, 800] as const;
const THING = [640, 640] as const;
/** The point of the picture seen at a height of the panel, 0 its foot (as the shader reads it). */
const down = (uv: readonly number[], height: number): number =>
  (uv[1] ?? 0) + (uv[3] ?? 0) * (1 - height);

describe('a picture in an opening of the altarpiece', () => {
  it('stands whole between the heights it is given when it is square', () => {
    const { uv, whole } = framed(THING, panel);
    expect(whole).toBe(true);
    expect(down(uv, 0.05)).toBeCloseTo(1);
    expect(down(uv, 0.85)).toBeCloseTo(0);
    // In the middle, and as wide as it is high.
    expect(uv[0] + uv[2] / 2).toBeCloseTo(0.5);
    expect(panel.w / uv[2]).toBeCloseTo(0.8 * panel.h);
    expect(uv[0]).toBeLessThan(0);
  });

  it('fills the opening when it is a painting of a place or a find, as it always did', () => {
    const shown = framed(SCENE, panel);
    expect(shown.whole).toBe(false);
    expect(shown).toEqual(framed(SCENE, { w: panel.w, h: panel.h }));
    const [left, top, w, h] = shown.uv;
    expect([top, h]).toEqual([0, 1]);
    expect(w).toBeCloseTo(panel.w / panel.h / 1.5);
    expect(left).toBeCloseTo((1 - w) / 2);
  });

  it('is cut to the opening where nobody asked for it whole, a wing for one', () => {
    const { uv, whole } = framed(THING, { w: 2.2, h: 5.8 });
    expect(whole).toBe(false);
    expect(uv[2]).toBeCloseTo(2.2 / 5.8);
    // A tall one keeps the part it is told to.
    expect(framed([600, 1200], { w: 4, h: 4, top: 0 }).uv).toEqual([0, 0, 1, 0.5]);
  });

  it('is never cut by the breath of the table', () => {
    const still = framed(THING, panel);
    for (const near of [0, 0.02, 0.05])
      for (const drift of [-0.02, 0.02]) {
        const [left, top, w, h] = breathed(still, near, drift);
        expect(left).toBeLessThanOrEqual(0);
        expect(left + w).toBeGreaterThanOrEqual(1);
        // Its foot and its head stay between the heights that are clear of the carving.
        expect(down([left, top, w, h], 0.05)).toBeGreaterThanOrEqual(1 - 1e-9);
        expect(down([left, top, w, h], 0.85)).toBeLessThanOrEqual(1e-9);
      }
    // Into a painting the eye goes as before.
    const [, , w] = breathed(framed(SCENE, panel), 0.05, 0);
    expect(w).toBeLessThan(framed(SCENE, panel).uv[2]);
  });
});
