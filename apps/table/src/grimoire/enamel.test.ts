import { describe, expect, it } from 'vitest';
import { enamel, glassOf } from './enamel.ts';

const pixels = (...colours: readonly (readonly [number, number, number, number])[]) =>
  new Uint8ClampedArray(colours.flat());

describe('the colour of the thrown dice', () => {
  it('is the glass of the die in the tray, not its glints or its lines', () => {
    const glass = glassOf(
      pixels([40, 60, 200, 255], [255, 255, 255, 255], [2, 2, 2, 255], [200, 0, 0, 0]),
    );
    expect(glass?.map(Math.round)).toEqual([40, 60, 200]);
  });
  it('is not the gilt of its edges, while there is another', () => {
    const mauve = [150, 100, 130, 255] as const;
    const gilt = [220, 160, 40, 255] as const;
    expect(glassOf(pixels(mauve, mauve, gilt, gilt, gilt))?.map(Math.round)).toEqual([
      150, 100, 130,
    ]);
    expect(glassOf(pixels(gilt, gilt))?.map(Math.round)).toEqual([220, 160, 40]);
  });
  it('is not read from a picture without a colour', () => {
    expect(glassOf(pixels([90, 90, 90, 255], [0, 0, 0, 0]))).toBeNull();
  });
  it('dyes numbers and pips alike', () => {
    const dyed = enamel([122, 22, 18], [20, 12, 10]);
    // Red as the wax is, and brighter: the lamp over a throw dulls it.
    expect(dyed.numbers.tint).toMatch(/^#(8|9|a)[0-9a-f]0[0-9a-f]0[0-9a-f]$/);
    expect(dyed.pips).toEqual(dyed.numbers);
    expect(dyed.backdrop[0]).toMatch(/^#[0-9a-f]{8}$/);
  });
});
