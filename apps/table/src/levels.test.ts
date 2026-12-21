import { describe, expect, it } from 'vitest';

import type { Campaign, Sheet } from './data.ts';
import { atLevel, cardLevel } from './levels.ts';
import { baseLevel } from './party.ts';
import { level, proficiency } from './sheet.ts';

const sheet = (classId: string, con: number, max: number, slots: number[]): Sheet =>
  ({
    classes: [{ classId, level: 3 }],
    abilities: { str: 10, dex: 10, con, int: 10, wis: 10, cha: 10 },
    hitPoints: { max, current: max },
    armorClass: 12,
    speedFt: 30,
    savingThrows: [],
    skills: { proficient: [], expertise: [] },
    spellSlots: { max: [...slots, ...Array<number>(9 - slots.length).fill(0)] },
    spellcasting: [],
    attacksPerAction: 1,
    concentration: null,
    conditions: [],
  }) as unknown as Sheet;

describe('a hero at a higher level (SRD 5.2.1)', () => {
  it('adds the hit die average plus Constitution for every level gained', () => {
    // A fighter (d10) with Constitution 16: 6 + 3 a level.
    const at5 = atLevel(sheet('fighter', 16, 34, []), 5);
    expect(level(at5)).toBe(5);
    expect(at5.hitPoints.max).toBe(34 + 2 * 9);
    expect(at5.hitPoints.current).toBe(34 + 2 * 9);
    expect(at5.attacksPerAction).toBe(2);
    expect(proficiency(at5)).toBe(3);
  });

  it("gives a wizard the full caster's slots and keeps a fighter without slots", () => {
    const wizard = atLevel(sheet('wizard', 14, 20, [4, 2]), 5);
    expect(wizard.spellSlots.max.slice(0, 4)).toEqual([4, 3, 2, 0]);
    expect(wizard.hitPoints.max).toBe(20 + 2 * 6);
    expect(atLevel(sheet('fighter', 10, 28, []), 9).spellSlots.max.every((n) => n === 0)).toBe(
      true,
    );
  });

  it('keeps the campaign sheet for its own level or below, and stops at 20', () => {
    const base = sheet('rogue', 12, 21, []);
    expect(atLevel(base, 3)).toBe(base);
    expect(atLevel(base, 1)).toBe(base);
    expect(level(atLevel(base, 40))).toBe(20);
  });

  it('a cleric at 4 has the slots of the table, and a hero whose campaign gave none keeps none', () => {
    expect(atLevel(sheet('cleric', 14, 24, [4, 2]), 4).spellSlots.max.slice(0, 3)).toEqual([
      4, 3, 0,
    ]);
    expect(atLevel(sheet('cleric', 14, 24, []), 4).spellSlots.max.every((n) => n === 0)).toBe(true);
  });
});

it('keeps the written level as the floor when the DM opens a book already raised to five', () => {
  const original = sheet('fighter', 16, 31, []);
  const campaign = (hero: object) => ({ heroes: [hero] }) as unknown as Campaign;
  expect(baseLevel(campaign({ sheet: original }))).toBe(3);
  expect(baseLevel(campaign({ sheet: atLevel(original, 5), baseLevel: 3 }))).toBe(3);
});

it('uses the level in a code offline and allows a linked book to correct it down to the written level', () => {
  expect(cardLevel(3, 5, null, false)).toEqual({ at: 5, lowest: 5 });
  expect(cardLevel(3, 5, 4, false)).toEqual({ at: 5, lowest: 5 });
  expect(cardLevel(3, 5, 4, true)).toEqual({ at: 4, lowest: 3 });
  expect(cardLevel(3, 5, null, true)).toEqual({ at: 5, lowest: 3 });
  expect(cardLevel(3, 5, 1, true)).toEqual({ at: 3, lowest: 3 });
  expect(cardLevel(3, 5, 21, true)).toEqual({ at: 20, lowest: 3 });
});
