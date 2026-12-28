import { describe, expect, it } from 'vitest';
import { factsOf } from './facts.ts';

const [W, H] = [20, 40];
function drawn(paint: (x: number, y: number) => readonly [number, number, number, number]) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) data.set(paint(x, y), (y * W + x) * 4);
  return factsOf(data, W, H);
}

describe('what the light knows of a picture', () => {
  it('finds the base a figure stands on, not its cloak', () => {
    const { foot } = drawn((x, y) => {
      const cloak = y >= 5 && y < 30 && x >= 1 && x < 19;
      const base = y >= 34 && y < 38 && x >= 5 && x < 15;
      return cloak || base ? [80, 60, 50, 255] : [0, 0, 0, 0];
    });
    expect(foot).toEqual([5 / W, 15 / W]);
  });

  it('finds the flames of a candlestick one by one, and takes no bone for a flame', () => {
    const { lamps } = drawn((x, y) => {
      const one = y >= 2 && y < 5 && x >= 3 && x < 5;
      const two = y >= 6 && y < 10 && x >= 14 && x < 17;
      const bone = y >= 20 && y < 26 && x >= 8 && x < 12;
      if (one || two) return [255, 220, 140, 255];
      return bone ? [235, 232, 226, 255] : [60, 50, 40, 255];
    });
    expect(lamps).toHaveLength(2);
    expect(lamps[0]?.[0]).toBeCloseTo(15.5 / W, 1);
    expect(lamps[0]?.[1]).toBeGreaterThan(0.75);
  });

  it('gives the light of the bright places of a painting', () => {
    const { light } = drawn((x) => (x < 4 ? [250, 150, 60, 255] : [10, 14, 30, 255]));
    expect(light[0]).toBeGreaterThan(0.6);
    expect(light[0]).toBeGreaterThan(light[2] * 2);
  });

  it('tells a thing cut out of its ground from a painting', () => {
    expect(drawn(() => [90, 80, 70, 255]).bare).toBe(0);
    expect(drawn((x) => (x < 5 ? [0, 0, 0, 0] : [90, 80, 70, 255])).bare).toBe(0.25);
  });

  it('says something of an empty picture too', () => {
    const { foot, lamps, light, bare } = drawn(() => [0, 0, 0, 0]);
    expect([foot, lamps, bare]).toEqual([[0.2, 0.8], [], 1]);
    expect(light.every((x) => x > 0)).toBe(true);
  });
});
