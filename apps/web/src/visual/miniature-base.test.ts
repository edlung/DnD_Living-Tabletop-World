import { describe, expect, it } from 'vitest';
import { miniatureGeometry } from './miniature-base.ts';

describe('Lighthouse miniature alignment', () => {
  it('centres the art independently of a stance with two separate feet', () => {
    const width = 80,
      height = 64;
    const pixels = new Uint8ClampedArray(width * height * 4);
    function paint(left: number, right: number, top: number, bottom: number) {
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x < right; x++) pixels[(y * width + x) * 4 + 3] = 255;
      }
    }
    paint(8, 56, 5, 43);
    paint(22, 28, 45, 58);
    paint(47, 60, 45, 58);
    pixels[3] = 25;
    const shape = miniatureGeometry(pixels, width, height);
    expect(shape?.center).toBe(34);
    expect(shape?.base).toMatchObject({ x: 41, span: 38 });
  });

  it('leaves a fully transparent asset at its default anchor', () => {
    expect(miniatureGeometry(new Uint8ClampedArray(32 * 32 * 4), 32, 32)).toBeNull();
  });
});
