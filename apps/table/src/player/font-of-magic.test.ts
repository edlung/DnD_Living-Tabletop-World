import { describe, expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import { FONT, pointsToSlot, slotToPoints } from './font-of-magic.ts';
import type { Kept } from './hero-state.ts';

const sheet = (level: number, slots: number[]): Sheet =>
  ({
    classes: [{ classId: 'sorcerer', level }],
    spellSlots: { max: [...slots, 0, 0, 0, 0, 0, 0].slice(0, 9), expended: [] },
  }) as unknown as Sheet;
const kept = (slots: number[], used = 0): Kept => ({
  hp: 20,
  slots,
  uses: used ? { [FONT]: used } : {},
});

describe('the Font of Magic', () => {
  it('turns a slot into as many points as its circle, while points are spent', () => {
    const s = sheet(5, [4, 3, 2]);
    expect(slotToPoints(s, kept([], 4), 2)).toEqual({ hp: 20, slots: [0, 1], uses: { [FONT]: 2 } });
    // No more points than the hero's level: nothing to gain at full points.
    expect(slotToPoints(s, kept([], 0), 1)).toBeNull();
    // No slot left of the circle.
    expect(slotToPoints(s, kept([0, 3], 4), 2)).toBeNull();
    expect(slotToPoints(sheet(1, [2]), kept([], 1), 1)).toBeNull();
  });

  it('turns points into a spent slot by the class’s table and level', () => {
    const s = sheet(5, [4, 3, 2]);
    expect(pointsToSlot(s, kept([1, 1, 1]), 3)).toEqual({
      hp: 20,
      slots: [1, 1, 0],
      uses: { [FONT]: 5 },
    });
    expect(pointsToSlot(s, kept([1]), 1)).toEqual({ hp: 20, slots: [0], uses: { [FONT]: 2 } });
    // Not enough points left, no spent slot, a circle above the level's.
    expect(pointsToSlot(s, kept([1, 1, 1], 1), 3)).toBeNull();
    expect(pointsToSlot(s, kept([]), 1)).toBeNull();
    expect(pointsToSlot(sheet(4, [4, 3]), kept([0, 0, 1]), 3)).toBeNull();
  });
});
