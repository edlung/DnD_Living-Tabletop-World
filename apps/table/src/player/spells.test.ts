import { describe, expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import { atLevel } from '../levels.ts';
import { spellDice, SPELLS, spellsOf } from './spells.ts';

const base = (classId: string, ability: 'wis' | 'int', spells: string[]): Sheet =>
  ({
    classes: [{ classId, level: 3 }],
    abilities: { str: 10, dex: 12, con: 14, int: 16, wis: 16, cha: 10 },
    hitPoints: { max: 20, current: 20 },
    armorClass: 12,
    speedFt: 30,
    savingThrows: [],
    skills: { proficient: [], expertise: [] },
    spellSlots: { max: [4, 2] },
    spellcasting: spells.length ? [{ source: classId, ability, spells }] : [],
  }) as unknown as Sheet;
const own = (ids: string[]) => ids.map((id) => ({ id, art: null }));
const ids = (sheet: Sheet, spells: string[]) => spellsOf(sheet, own(spells)).map((s) => s.id);

describe('the spells on a card', () => {
  it('every spell has its words, and what it rolls is whole', () => {
    for (const [id, spell] of Object.entries(SPELLS)) {
      expect(spell.name.length, id).toBeGreaterThan(2);
      expect(spell.line.length, id).toBeGreaterThan(20);
      expect(spell.level, id).toBeGreaterThanOrEqual(0);
      expect(spell.level, id).toBeLessThanOrEqual(3);
      // A spell that rolls an attack or asks a save and deals damage says how much.
      if (spell.dice) expect(spell.dice.count * spell.dice.sides, id).toBeGreaterThan(0);
    }
  });

  it('gives a cleric of the 3rd level its book’s spells and the class’s set, by circle', () => {
    const list = ids(base('cleric', 'wis', ['healing-word', 'detect-magic']), [
      'healing-word',
      'detect-magic',
    ]);
    expect(list.slice(0, 3)).toEqual(['sacred-flame', 'guidance', 'light']);
    // The book's own first within their circle.
    expect(list.slice(3, 5)).toEqual(['healing-word', 'detect-magic']);
    expect(list).toContain('cure-wounds');
    expect(list).toContain('spiritual-weapon');
    // No slots of the 3rd circle yet.
    expect(list).not.toContain('spirit-guardians');
    expect(new Set(list).size).toBe(list.length);
  });

  it('opens the 3rd circle at the 5th level, and never gives magic to a world without it', () => {
    const wizard = base('wizard', 'int', ['detect-magic', 'misty-step']);
    expect(ids(wizard, ['detect-magic', 'misty-step'])).not.toContain('fireball');
    const fifth = atLevel(wizard, 5);
    expect(ids(fifth, ['detect-magic', 'misty-step'])).toEqual(
      expect.arrayContaining(['fire-bolt', 'magic-missile', 'scorching-ray', 'fireball']),
    );
    // A cleric the book gave no spells (a world without magic) gets none from the client.
    expect(spellsOf(base('cleric', 'wis', []), [])).toEqual([]);
    // A fighter with a book spell gets no class set.
    const fighter = { ...base('fighter', 'int', ['detect-magic']) };
    expect(ids(fighter, ['detect-magic'])).toEqual(['detect-magic']);
  });

  it('rolls a cantrip’s dice by the hero’s level and a healing with the ability and the domain', () => {
    const wizard = base('wizard', 'int', ['detect-magic']);
    expect(spellDice(wizard, 'fire-bolt')).toBe('1к10');
    expect(spellDice(atLevel(wizard, 5), 'fire-bolt')).toBe('2к10');
    expect(spellDice(atLevel(wizard, 11), 'fire-bolt')).toBe('3к10');
    expect(spellDice(wizard, 'magic-missile')).toBe('1к4+1');
    expect(spellDice(wizard, 'fireball')).toBe('8к6');
    expect(spellDice(wizard, 'shield')).toBeNull();
    // A Life cleric of the 3rd level: Wisdom +3 and Disciple of Life 2 + the circle.
    const cleric = base('cleric', 'wis', ['healing-word']);
    expect(spellDice(cleric, 'healing-word')).toBe('2к4+6');
    expect(spellDice(cleric, 'cure-wounds')).toBe('2к8+6');
    expect(spellDice(cleric, 'spiritual-weapon')).toBe('1к8+3');
    expect(spellDice(cleric, 'sacred-flame')).toBe('1к8');
  });
});
