import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { featuresAt } from '../features.ts';
import { spellDice, spellsOf } from '../spells.ts';
import { classLine } from '../subclass.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'paladin', level }],
    abilities: { str: 16, dex: 10, con: 14, int: 8, wis: 12, cha: 16 },
    hitPoints: { max: 28, current: 28 },
    armorClass: 18,
    speedFt: 30,
    savingThrows: ['wis', 'cha'],
    skills: { proficient: ['athletics'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [3, 0, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [{ source: 'paladin', ability: 'cha', spells: ['bless', 'shield-of-faith'] }],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string, more: Partial<Sheet> = {}) =>
  featuresAt(sheet(level, more)).find((f) => f.id === id);

describe('the Paladin on the card', () => {
  it('has the class’s features at each level, the oath’s from the third', () => {
    expect(ids(1)).toEqual(['lay-on-hands']);
    expect(ids(2)).toEqual(['lay-on-hands', 'paladins-smite']);
    expect(ids(3)).toEqual(['lay-on-hands', 'paladins-smite', 'channel-divinity', 'sacred-weapon']);
    expect(ids(20)).toEqual([
      'lay-on-hands',
      'paladins-smite',
      'channel-divinity',
      'faithful-steed',
      'aura-of-protection',
      'radiant-strikes',
      'sacred-weapon',
      'aura-of-devotion',
      'smite-of-protection',
      'holy-nimbus',
    ]);
    expect(classLine(sheet(3))).toBe('Паладин, 3 уровень · Клятва преданности');
  });

  it('counts the hands’ store, the channel and the auras with the hero’s numbers', () => {
    expect(feature(3, 'lay-on-hands')).toMatchObject({ uses: { max: 3, recharge: 'long' } });
    expect(feature(3, 'lay-on-hands')?.text).toContain('Запас 15 хитов');
    expect(feature(14, 'lay-on-hands')?.text).toContain('ослепление');
    expect(feature(3, 'channel-divinity')?.uses).toEqual({ max: 2, recharge: 'short-one' });
    expect(feature(11, 'channel-divinity')?.uses?.max).toBe(3);
    // Charisma +3: so many foes are abjured, against 8 + 3 + the proficiency of the ninth level.
    expect(feature(9, 'channel-divinity')?.text).toContain('до 3 существ');
    expect(feature(9, 'channel-divinity')?.text).toContain('Сл 15');
    expect(feature(6, 'aura-of-protection')?.text).toContain('в 10 футах прибавляете +3');
    expect(feature(18, 'aura-of-protection')?.text).toContain('в 30 футах');
    expect(feature(10, 'aura-of-protection')?.text).toContain('Аура отваги');
    expect(feature(3, 'sacred-weapon')?.text).toContain('+3 к попаданию');
    expect(feature(11, 'radiant-strikes')?.action?.formula).toBe('1к8');
  });

  it('names the smite in the tone of a book without arms', () => {
    expect(feature(2, 'paladins-smite')?.name).toBe('Божественная кара');
    expect(feature(2, 'paladins-smite', { plain: true })?.name).toBe('Решающий удар');
    expect(feature(9, 'channel-divinity', { plain: true })?.text).toContain('Осадить (действие)');
  });

  it('has the class’s spells by its level, cast with Charisma', () => {
    const own = [{ id: 'bless' }, { id: 'shield-of-faith' }];
    const at = (level: number) => spellsOf(atLevel(sheet(3), level), own).map((s) => s.id);
    expect(at(3)).toEqual([
      'bless',
      'shield-of-faith',
      'cure-wounds',
      'divine-smite',
      'protection-from-evil-and-good',
    ]);
    // The second circle from the fifth level; the third from the ninth.
    expect(at(5)).toContain('aid');
    expect(at(5)).not.toContain('revivify');
    expect(at(9)).toContain('revivify');
    expect(spellDice(sheet(3), 'divine-smite')).toBe('2к8');
    expect(spellDice(sheet(3), 'cure-wounds')).toBe('2к8+3');
    // A world without magic: no spells of the book's own, none of the class's.
    expect(spellsOf(sheet(3, { spellcasting: [] }), [])).toEqual([]);
  });

  it('strikes twice from the fifth level and gains a half-caster’s slots', () => {
    const fifth = atLevel(sheet(3), 5);
    expect(fifth.attacksPerAction).toBe(2);
    expect(fifth.spellSlots.max.slice(0, 3)).toEqual([4, 2, 0]);
    // d10: six a level, Constitution +2.
    expect(fifth.hitPoints.max).toBe(28 + 2 * 8);
  });
});
