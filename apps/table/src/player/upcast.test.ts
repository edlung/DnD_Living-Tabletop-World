import { describe, expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import { extraDice, upcastRolls } from './upcast.ts';

const sheet = (classId: string, slots: number[], ability = 'wis'): Sheet =>
  ({
    classes: [{ classId, level: 5 }],
    abilities: { str: 10, dex: 12, con: 14, int: 16, wis: 16, cha: 16 },
    spellSlots: { max: [...slots, 0, 0, 0, 0, 0, 0].slice(0, 9), expended: [] },
    spellcasting: [{ source: classId, ability, spells: [] }],
  }) as unknown as Sheet;

describe('a spell cast with a higher slot', () => {
  it('knows the dice a higher slot adds, and only dice of the spell’s own kind', () => {
    expect(extraDice('cure-wounds')).toEqual({ count: 2, sides: 8 });
    expect(extraDice('fireball')).toEqual({ count: 1, sides: 6 });
    expect(extraDice('magic-missile')).toBeNull();
    expect(extraDice('aid')).toBeNull();
    expect(extraDice('fire-bolt')).toBeNull();
  });

  it('counts the roll at each higher circle the hero has slots of', () => {
    const cleric = sheet('cleric', [4, 3, 2]);
    expect(upcastRolls(cleric, 'cure-wounds')).toEqual([
      // Wisdom +3, and a Life cleric's 2 + the slot's circle.
      [2, '4к8+7'],
      [3, '6к8+8'],
    ]);
    expect(upcastRolls(cleric, 'spirit-guardians')).toEqual([]);
    // A Warlock's slots are all of one circle.
    expect(upcastRolls(sheet('warlock', [0, 0, 2], 'cha'), 'hellish-rebuke')).toEqual([
      [3, '4к10'],
    ]);
  });
});
