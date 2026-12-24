import { describe, expect, it } from 'vitest';

import { rest, solid, type DieSides } from './solid.ts';
import { dot } from './vec.ts';

const ALL: readonly DieSides[] = [4, 6, 8, 10, 12, 20];

describe("the table's dice", () => {
  it('have as many sides as their name says, each number once', () => {
    for (const sides of ALL) {
      const numbers = solid(sides)
        .map((side) => side.num)
        .sort((a, b) => a - b);
      expect(numbers).toEqual(Array.from({ length: sides }, (_, i) => i + 1));
    }
  });

  it('come to rest with the rolled number towards the eye', () => {
    for (const sides of ALL)
      for (let value = 1; value <= sides; value += 1) {
        const lie = rest(sides, value);
        const towards = solid(sides)
          .map((side) => ({ num: side.num, z: dot(lie[2], side.n) }))
          .sort((a, b) => b.z - a.z)[0];
        expect(towards?.num).toBe(value);
      }
  });
});
