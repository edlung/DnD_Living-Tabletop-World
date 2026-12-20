import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { initiative, skillBonus } from '../../sheet.ts';
import { featuresAt } from '../features.ts';
import { spellDice, spellsOf } from '../spells.ts';
import { classLine } from '../subclass.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'bard', level }],
    abilities: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 16 },
    hitPoints: { max: 24, current: 24 },
    armorClass: 13,
    speedFt: 30,
    savingThrows: ['dex', 'cha'],
    skills: { proficient: ['performance', 'history'], expertise: ['performance'] },
    attacksPerAction: 1,
    spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [{ source: 'bard', ability: 'cha', spells: ['vicious-mockery', 'healing-word'] }],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string, more: Partial<Sheet> = {}) =>
  featuresAt(sheet(level, more)).find((f) => f.id === id);

describe('the Bard on the card', () => {
  it('has the class’s features at each level, the College of Lore’s from the third', () => {
    expect(ids(1)).toEqual(['bardic-inspiration']);
    expect(ids(3)).toEqual(['bardic-inspiration', 'jack-of-all-trades', 'cutting-words']);
    expect(ids(20)).toEqual([
      'bardic-inspiration',
      'jack-of-all-trades',
      'countercharm',
      'magical-secrets',
      'words-of-creation',
      'cutting-words',
      'magical-discoveries',
      'peerless-skill',
    ]);
    expect(classLine(sheet(3))).toBe('Бард, 3 уровень · Коллегия знаний');
  });

  it('inspires as often as its Charisma, with the die of its level', () => {
    const die = (level: number) => feature(level, 'bardic-inspiration')?.action?.formula;
    expect([1, 5, 10, 15].map(die)).toEqual(['1к6', '1к8', '1к10', '1к12']);
    // Charisma +3; a long rest gives them back, any rest from the fifth level.
    expect(feature(3, 'bardic-inspiration')?.uses).toEqual({ max: 3, recharge: 'long' });
    expect(feature(5, 'bardic-inspiration')?.uses).toEqual({ max: 3, recharge: 'short-all' });
    expect(feature(3, 'bardic-inspiration', { plain: true })?.name).toBe('Воодушевление');
    // Cutting Words spends an inspiration and rolls its die.
    expect(feature(5, 'cutting-words')?.action).toEqual({
      label: 'Острое словцо',
      formula: '1к8',
      spends: 'bardic-inspiration',
    });
  });

  it('adds half its proficiency where it has none, initiative with it', () => {
    // Proficiency +2 at the third level: +1; +3 at the fifth: +1; +4 at the ninth: +2.
    expect(skillBonus(sheet(1), 'stealth')).toBe(2);
    expect(skillBonus(sheet(3), 'stealth')).toBe(3);
    expect(skillBonus(sheet(9), 'stealth')).toBe(4);
    expect(initiative(sheet(3))).toBe(3);
    // A skill it has, and one by Expertise, stay by the rules.
    expect(skillBonus(sheet(3), 'history')).toBe(2);
    expect(skillBonus(sheet(3), 'performance')).toBe(7);
    expect(feature(9, 'jack-of-all-trades')?.text).toContain('+2 к проверкам');
    // Another class adds nothing.
    expect(initiative(sheet(3, { classes: [{ classId: 'rogue', level: 3 }] }))).toBe(2);
  });

  it('has the class’s spells by its level, cast with Charisma', () => {
    const own = [{ id: 'vicious-mockery' }, { id: 'healing-word' }];
    const at = (level: number) => spellsOf(atLevel(sheet(3), level), own).map((s) => s.id);
    expect(at(3)).toEqual([
      'vicious-mockery',
      'light',
      'healing-word',
      'dissonant-whispers',
      'faerie-fire',
      'thunderwave',
      'cure-wounds',
      'hold-person',
    ]);
    expect(at(5)).toContain('hypnotic-pattern');
    expect(at(5)).not.toContain('fireball');
    // Magical Discoveries: the two the card takes.
    expect(at(6)).toEqual(expect.arrayContaining(['fireball', 'counterspell']));
    expect(atLevel(sheet(3), 5).spellSlots.max.slice(0, 3)).toEqual([4, 3, 2]);
    expect(spellDice(sheet(3), 'vicious-mockery')).toBe('1к6');
    expect(spellDice(sheet(5), 'vicious-mockery')).toBe('2к6');
    expect(spellDice(sheet(3), 'dissonant-whispers')).toBe('3к6');
  });
});
