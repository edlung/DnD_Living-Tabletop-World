import { expect, it } from 'vitest';

import { landing } from './board.ts';

it('leaves every die of a throw whole on the glass', () => {
  for (const atFight of [true, false])
    for (const count of [1, 2, 3, 5, 6, 9, 12])
      for (const { x, y, size } of landing(count, atFight)) {
        // Shares of a 16 to 9 glass; a die's half is a share of its short side.
        expect(x + (size * 9) / 16, `${String(count)} dice`).toBeLessThanOrEqual(0.98);
        expect(y + size, `${String(count)} dice`).toBeLessThanOrEqual(1);
        expect(y - size).toBeGreaterThanOrEqual(0);
      }
});
