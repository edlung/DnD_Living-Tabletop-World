import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { featuresAt } from '../features.ts';
import { spellDice, spellsOf } from '../spells.ts';
import { classLine } from '../subclass.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'ranger', level }],
    abilities: { str: 12, dex: 16, con: 14, int: 10, wis: 14, cha: 10 },
    hitPoints: { max: 28, current: 28 },
    armorClass: 15,
    speedFt: 30,
    savingThrows: ['str', 'dex'],
    skills: { proficient: ['survival'], expertise: ['survival'] },
    attacksPerAction: 1,
    spellSlots: { max: [3, 0, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [{ source: 'ranger', ability: 'wis', spells: ['hunters-mark', 'cure-wounds'] }],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string, more: Partial<Sheet> = {}) =>
  featuresAt(sheet(level, more)).find((f) => f.id === id);

describe('the Ranger on the card', () => {
  it('has the class’s features at each level, the Hunter’s from the third', () => {
    expect(ids(1)).toEqual(['favored-enemy']);
    expect(ids(3)).toEqual(['favored-enemy', 'hunters-lore', 'hunters-prey']);
    expect(ids(20)).toEqual([
      'favored-enemy',
      'roving',
      'tireless',
      'natures-veil',
      'feral-senses',
      'hunters-lore',
      'hunters-prey',
      'defensive-tactics',
      'superior-hunters-defense',
    ]);
    expect(classLine(sheet(3))).toBe('Следопыт, 3 уровень · Охотник');
  });

  it('casts the mark without a slot by the class’s table, and rolls its die', () => {
    const uses = (level: number) => feature(level, 'favored-enemy')?.uses?.max;
    expect([1, 5, 9, 13, 17].map(uses)).toEqual([2, 3, 4, 5, 6]);
    expect(feature(3, 'favored-enemy')?.action?.formula).toBe('1к6');
    expect(feature(20, 'favored-enemy')?.action?.formula).toBe('1к10');
    expect(feature(13, 'favored-enemy')?.text).toContain('не сбивает вашу концентрацию');
    expect(feature(3, 'favored-enemy', { plain: true })?.name).toBe('Избранная цель');
    expect(feature(3, 'hunters-prey')?.action?.formula).toBe('1к8');
    // Wisdom +2: so many times, and so much beside the die.
    expect(feature(10, 'tireless')).toMatchObject({
      uses: { max: 2, recharge: 'long' },
      action: { formula: '1к8+2' },
    });
  });

  it('has the class’s spells by its level, cast with Wisdom', () => {
    const own = [{ id: 'hunters-mark' }, { id: 'cure-wounds' }];
    const at = (level: number) => spellsOf(atLevel(sheet(3), level), own).map((s) => s.id);
    expect(at(3)).toEqual(['hunters-mark', 'cure-wounds', 'entangle', 'detect-magic']);
    expect(at(5)).toContain('pass-without-trace');
    expect(at(9)).toContain('dispel-magic');
    expect(spellDice(sheet(3), 'hunters-mark')).toBe('1к6');
    expect(spellDice(sheet(3), 'cure-wounds')).toBe('2к8+2');
  });

  it('strikes twice from the fifth level and roves from the sixth', () => {
    expect(atLevel(sheet(3), 5)).toMatchObject({ attacksPerAction: 2, speedFt: 30 });
    expect(atLevel(sheet(3), 6).speedFt).toBe(40);
    expect(atLevel(sheet(6, { speedFt: 40 }), 9).speedFt).toBe(40);
    expect(atLevel(sheet(3), 5).spellSlots.max.slice(0, 2)).toEqual([4, 2]);
  });
});
