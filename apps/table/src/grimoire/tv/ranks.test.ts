import { describe, expect, it } from 'vitest';

import { ranks } from './ranks.ts';

const at = (id: string, x: number, y: number) => ({ id, x, y });

describe('figures one behind another', () => {
  it('step aside by turns, and nobody else does', () => {
    const steps = ranks([
      at('a', 1, 2),
      at('b', 1, 3),
      at('c', 1, 4),
      at('far', 1, 6),
      at('d', 4, 3),
    ]);
    expect([...steps.keys()]).toEqual(['a', 'b', 'c']);
    expect(steps.get('a')).toBeLessThan(0);
    expect(steps.get('b')).toBeGreaterThan(0);
    expect(steps.get('c')).toBe(steps.get('a'));
  });
  it('keep a row together: two side by side stay a whole square apart', () => {
    const block = ranks([at('a', 4, 3), at('b', 5, 3), at('c', 4, 4), at('d', 5, 4)]);
    expect(block.get('a')).toBe(block.get('b'));
    expect(block.get('c')).toBe(block.get('d'));
    // Nobody leaves the square: half of it is there to each side.
    for (const step of block.values()) expect(Math.abs(step)).toBeLessThan(0.5);
  });
});
