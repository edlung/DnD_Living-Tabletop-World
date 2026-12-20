import { describe, expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import type { RollResult } from '../roll.ts';
import { cardRoll } from './card-roll.ts';
import { featuresAt } from './features.ts';
import {
  athleteEdge,
  classLine,
  critFrom,
  critNote,
  discipleBonus,
  keptD20,
  subclassFeatures,
  subclassOf,
  survivor,
} from './subclass.ts';

const sheet = (classId: string, level: number): Sheet => ({
  classes: [{ classId, level }],
  abilities: { str: 16, dex: 14, con: 14, int: 16, wis: 16, cha: 8 },
  hitPoints: { max: 30, current: 30 },
  armorClass: 16,
  speedFt: 30,
  savingThrows: ['str', 'con'],
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: [] },
  spellcasting: [],
});

describe('class features on the card’s rolls', () => {
  const kept = { hp: 20, slots: [] };
  const dex = { d20: '1', save: 'dex', formula: '1к20+2', label: 'Спасбросок: Ловкость' };
  const init = { d20: '1', check: '1', label: 'Инициатива' };

  it('uses Danger Sense from level two while able and cancels it against restraint', () => {
    const hero = sheet('barbarian', 2);
    expect(cardRoll(dex, sheet('barbarian', 1), kept, null)).toMatchObject({ mode: null });
    expect(cardRoll(dex, hero, kept, null)).toMatchObject({ mode: 'advantage' });
    for (const condition of ['restrained', 'incapacitated'] as const) {
      expect(cardRoll(dex, hero, { ...kept, conditions: [condition] }, null)).toMatchObject({
        mode: null,
      });
    }
  });

  it('uses Feral Instinct at level seven and treats initiative as a Dexterity check', () => {
    expect(cardRoll(init, sheet('barbarian', 6), kept, null)).toMatchObject({
      mode: null,
      modifier: 2,
    });
    expect(cardRoll(init, sheet('barbarian', 7), kept, null)).toMatchObject({
      mode: 'advantage',
      modifier: 2,
    });
    expect(
      cardRoll(init, sheet('fighter', 3), { ...kept, conditions: ['poisoned'] }, null),
    ).toMatchObject({ mode: null });
  });
});

const d20 = (value: number, dropped?: number): RollResult => ({
  id: 'test',
  label: 'Длинный меч: атака',
  formula: '1к20+5',
  dice: [
    { sides: 20, value },
    ...(dropped === undefined ? [] : [{ sides: 20 as const, value: dropped, dropped: true }]),
  ],
  modifier: 5,
  total: value + 5,
  mode: dropped === undefined ? null : 'advantage',
  natural: value === 20 ? 'twenty' : value === 1 ? 'one' : null,
});

const ids = (classId: string, level: number) =>
  subclassFeatures(classId, level, sheet(classId, level)).map((f) => f.id);

describe('the SRD subclass of each class (offline Stage 1410)', () => {
  it('comes at the 3rd level, one for each of the library’s classes', () => {
    expect(subclassOf('fighter', 2)).toBeNull();
    expect(subclassOf('fighter', 3)?.name).toBe('Чемпион');
    expect(subclassOf('rogue', 3)?.name).toBe('Вор');
    expect(subclassOf('cleric', 3)?.name).toBe('Домен Жизни');
    expect(subclassOf('wizard', 3)?.name).toBe('Воплотитель');
    expect(subclassOf('artificer', 3)).toBeNull();
    expect(classLine(sheet('fighter', 3))).toBe('Воин, 3 уровень · Чемпион');
    expect(classLine(sheet('rogue', 2))).toBe('Плут, 2 уровень');
  });

  it('its features grow with the level and are marked with its name', () => {
    expect(ids('fighter', 3)).toEqual(['improved-critical', 'remarkable-athlete']);
    expect(ids('fighter', 18)).toEqual([
      'improved-critical',
      'remarkable-athlete',
      'heroic-warrior',
      'survivor',
    ]);
    expect(ids('rogue', 17)).toContain('thiefs-reflexes');
    expect(ids('cleric', 6)).toContain('blessed-healer');
    expect(ids('wizard', 14)).toContain('overchannel');
    const all = featuresAt(sheet('fighter', 3));
    expect(all.map((f) => f.from ?? '')).toEqual(['', '', '', 'Чемпион', 'Чемпион']);
  });

  it('puts the hero’s numbers in the words', () => {
    const life = subclassFeatures('cleric', 5, sheet('cleric', 5));
    expect(life.find((f) => f.id === 'preserve-life')?.text).toContain('25 хитов');
    expect(life.find((f) => f.id === 'life-spells')?.text).toContain('Возрождение');
    expect(life.find((f) => f.id === 'life-spells')?.text).not.toContain('Аура жизни');
    const evoker = subclassFeatures('wizard', 10, sheet('wizard', 10));
    expect(evoker.find((f) => f.id === 'empowered-evocation')?.text).toBe(
      '+3 к одному броску урона заклинания воплощения волшебника.',
    );
    expect(
      subclassFeatures('fighter', 15, sheet('fighter', 15)).find(
        (f) => f.id === 'improved-critical',
      )?.name,
    ).toBe('Превосходный критический удар');
  });
});

describe('what the subclass does to the rolls', () => {
  it('a Champion’s weapon attack is critical on 19, from the 15th level on 18', () => {
    expect([critFrom(sheet('fighter', 2)), critFrom(sheet('fighter', 3))]).toEqual([20, 19]);
    expect(critFrom(sheet('fighter', 15))).toBe(18);
    expect(critFrom(sheet('rogue', 15))).toBe(20);
    const champ = sheet('fighter', 3);
    expect(critNote(champ, 'Длинный меч: атака', d20(19))).toContain('Критическое попадание: 19');
    expect(critNote(champ, 'Длинный меч: атака', d20(18))).toBe('');
    expect(critNote(champ, 'Длинный меч: атака', d20(20))).toBe('');
    expect(critNote(champ, 'Длинный меч: урон', d20(19))).toBe('');
    // With advantage the kept die counts, not the dropped one.
    expect(keptD20(d20(12, 19))).toBe(12);
    expect(critNote(champ, 'Длинный меч: атака', d20(12, 19))).toBe('');
  });

  it('a Champion has advantage on initiative and Athletics; the Survivor on death saves', () => {
    const champ = sheet('fighter', 3);
    expect(athleteEdge(champ, 'Инициатива')).toBe(true);
    expect(athleteEdge(champ, 'Атлетика')).toBe(true);
    expect(athleteEdge(champ, 'Акробатика')).toBe(false);
    expect(athleteEdge(sheet('fighter', 2), 'Инициатива')).toBe(false);
    expect([survivor(champ), survivor(sheet('fighter', 18))]).toEqual([false, true]);
  });

  it('a Life cleric’s healing with a slot gives 2 + its circle more', () => {
    expect(discipleBonus(sheet('cleric', 3), 1)).toBe(3);
    expect(discipleBonus(sheet('cleric', 2), 1)).toBe(0);
    expect(discipleBonus(sheet('wizard', 3), 1)).toBe(0);
  });
});
