import type { RollGroup } from '@ltw/contracts';
import { expect, it } from 'vitest';
import { sumWords } from './words.ts';

it('shows the physical face and the value counted for Reliable Talent on table and combat receipts', () => {
  const check: RollGroup = {
    purpose: 'check',
    dice: [{ sides: 20, value: 2 }],
    modifier: 9,
    total: 19,
  };
  expect(sumWords({ ...check, minimumD20: 10 })).toBe('2 → 10 + 9 = 19');
  expect(sumWords(check)).toBe('2 → 10 + 9 = 19');
  expect(
    sumWords({
      ...check,
      dice: [
        { sides: 20, value: 2 },
        { sides: 20, value: 7 },
      ],
    }),
  ).toBe('(2, 7) → 10 + 9 = 19');
  expect(
    sumWords({
      ...check,
      minimumD20: 10,
      dice: [{ sides: 20, value: 16 }],
      modifier: 0,
      total: 16,
    }),
  ).toBe('16');
});
