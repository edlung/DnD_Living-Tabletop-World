import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { featuresAt } from '../features.ts';
import { spellDice, spellsOf } from '../spells.ts';
import { classLine } from '../subclass.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'druid', level }],
    abilities: { str: 10, dex: 14, con: 14, int: 12, wis: 16, cha: 8 },
    hitPoints: { max: 24, current: 24 },
    armorClass: 15,
    speedFt: 30,
    savingThrows: ['int', 'wis'],
    skills: { proficient: ['nature'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [{ source: 'druid', ability: 'wis', spells: ['starry-wisp', 'cure-wounds'] }],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string) => featuresAt(sheet(level)).find((f) => f.id === id);

describe('the Druid on the card', () => {
  it('has the class’s features at each level, the Circle of the Land’s from the third', () => {
    expect(ids(1)).toEqual(['druidic']);
    expect(ids(3)).toEqual([
      'druidic',
      'wild-shape',
      'wild-companion',
      'circle-spells',
      'lands-aid',
    ]);
    expect(ids(20)).toEqual([
      'druidic',
      'wild-shape',
      'wild-companion',
      'wild-resurgence',
      'elemental-fury',
      'archdruid',
      'circle-spells',
      'lands-aid',
      'natural-recovery',
      'natures-ward',
      'natures-sanctuary',
    ]);
    expect(classLine(sheet(3))).toBe('Друид, 3 уровень · Круг земли');
  });

  it('takes a beast’s shape by the class’s table', () => {
    const uses = (level: number) => feature(level, 'wild-shape')?.uses;
    expect([2, 6, 17].map((level) => uses(level)?.max)).toEqual([2, 3, 4]);
    expect(uses(3)?.recharge).toBe('short-one');
    expect(feature(3, 'wild-shape')?.text).toContain('до 1/4, без полёта — на 1 ч');
    expect(feature(3, 'wild-shape')?.text).toContain('3 временных хита');
    expect(feature(8, 'wild-shape')?.text).toContain('до 1, можно летающего — на 4 ч');
    // The Land's Aid spends a shape; its dice grow at the tenth and the fourteenth level.
    expect([3, 10, 14].map((level) => feature(level, 'lands-aid')?.action)).toEqual([
      { combat: true, label: 'Помощь земли', formula: '2к6', spends: 'wild-shape' },
      { combat: true, label: 'Помощь земли', formula: '3к6', spends: 'wild-shape' },
      { combat: true, label: 'Помощь земли', formula: '4к6', spends: 'wild-shape' },
    ]);
    // Wisdom +3, proficiency +2.
    expect(feature(3, 'lands-aid')?.text).toContain('Сл 13');
    expect(feature(6, 'natural-recovery')?.text).toContain('общим кругом до 3');
  });

  it('has the class’s spells and the temperate land’s, cast with Wisdom', () => {
    const own = [{ id: 'starry-wisp' }, { id: 'cure-wounds' }];
    const at = (level: number) => spellsOf(atLevel(sheet(3), level), own).map((s) => s.id);
    expect(at(3)).toEqual([
      'starry-wisp',
      'guidance',
      'shocking-grasp',
      'cure-wounds',
      'speak-with-animals',
      'entangle',
      'faerie-fire',
      'healing-word',
      'thunderwave',
      'sleep',
      'misty-step',
      'moonbeam',
    ]);
    expect(at(5)).toEqual(expect.arrayContaining(['call-lightning', 'lightning-bolt']));
    expect(atLevel(sheet(3), 5).spellSlots.max.slice(0, 3)).toEqual([4, 3, 2]);
    expect(spellDice(sheet(3), 'moonbeam')).toBe('2к10');
    expect(spellDice(sheet(3), 'cure-wounds')).toBe('2к8+3');
  });

  it('adds its Wisdom to a cantrip’s damage from the seventh level', () => {
    expect(spellDice(sheet(3), 'starry-wisp')).toBe('1к8');
    expect(spellDice(sheet(5), 'starry-wisp')).toBe('2к8');
    expect(spellDice(sheet(7), 'starry-wisp')).toBe('2к8+3');
    expect(spellDice(sheet(7), 'shocking-grasp')).toBe('2к8+3');
    // Not to a spell of a circle.
    expect(spellDice(sheet(7), 'moonbeam')).toBe('2к10');
    expect(feature(7, 'elemental-fury')?.text).toContain('+3 к урону заговоров');
    expect(feature(15, 'elemental-fury')?.name).toBe('Улучшенная ярость стихий');
  });
});
