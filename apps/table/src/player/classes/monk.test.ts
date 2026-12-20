import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { weaponRoll } from '../../sheet.ts';
import { featuresAt } from '../features.ts';
import { classLine } from '../subclass.ts';
import { martialDie } from './monk.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'monk', level }],
    abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
    hitPoints: { max: 24, current: 24 },
    armorClass: 16,
    speedFt: 40,
    savingThrows: ['str', 'dex'],
    skills: { proficient: ['acrobatics'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string, more: Partial<Sheet> = {}) =>
  featuresAt(sheet(level, more)).find((f) => f.id === id);

describe('the Monk on the card', () => {
  it('has the class’s features at each level, the subclass’s from the third', () => {
    expect(ids(1)).toEqual(['martial-arts']);
    expect(ids(2)).toEqual(['martial-arts', 'focus', 'uncanny-metabolism']);
    expect(ids(3)).toEqual([
      'martial-arts',
      'focus',
      'uncanny-metabolism',
      'deflect-attacks',
      'open-hand-technique',
    ]);
    expect(ids(20)).toEqual([
      'martial-arts',
      'focus',
      'uncanny-metabolism',
      'deflect-attacks',
      'slow-fall',
      'stunning-strike',
      'empowered-strikes',
      'evasion',
      'acrobatic-movement',
      'self-restoration',
      'disciplined-survivor',
      'perfect-focus',
      'superior-defense',
      'open-hand-technique',
      'wholeness-of-body',
      'fleet-step',
      'quivering-palm',
    ]);
    expect(classLine(sheet(3))).toBe('Монах, 3 уровень · Воин открытой ладони');
  });

  it('has a focus point a level, back after any rest, and the die of the class’s table', () => {
    expect(feature(3, 'focus')?.uses).toEqual({ max: 3, recharge: 'short-all' });
    expect(feature(11, 'focus')?.uses?.max).toBe(11);
    expect(feature(3, 'focus')?.text).toContain('два безоружных удара');
    expect(feature(10, 'focus')?.text).toContain('три безоружных удара');
    expect([1, 4, 5, 10, 11, 16, 17, 20].map(martialDie)).toEqual([6, 6, 8, 8, 10, 10, 12, 12]);
  });

  it('rolls with the hero’s numbers', () => {
    // Dexterity +3 and the level: what a deflected attack loses.
    expect(feature(3, 'deflect-attacks')?.action?.formula).toBe('1к10+6');
    expect(feature(13, 'deflect-attacks')?.name).toBe('Отражение энергии');
    expect(feature(5, 'uncanny-metabolism')?.action).toMatchObject({
      formula: '1к8+5',
      heals: true,
    });
    // Wisdom +3: 8 + 3 + proficiency.
    expect(feature(5, 'stunning-strike')?.text).toContain('Сл 14');
    expect(feature(6, 'wholeness-of-body')).toMatchObject({
      uses: { max: 3, recharge: 'long' },
      action: { formula: '1к8+3', heals: true },
    });
    expect(feature(4, 'slow-fall')?.text).toContain('на 20');
    expect(feature(17, 'quivering-palm')?.name).toBe('Дрожащая ладонь');
    expect(feature(17, 'quivering-palm', { plain: true })?.name).toBe('Отложенный приём');
  });

  it('strikes with the bare hand on Dexterity, by the class’s die where it is the larger', () => {
    expect(weaponRoll(sheet(3), 'unarmed')).toEqual({ attack: 5, damage: '1к6+3' });
    expect(weaponRoll(sheet(5), 'unarmed')).toEqual({ attack: 6, damage: '1к8+3' });
    // A dagger's к4 grows to the class's die; a quarterstaff is struck on Dexterity too.
    expect(weaponRoll(sheet(5), 'dagger')?.damage).toBe('1к8+3');
    expect(weaponRoll(sheet(3), 'quarterstaff')).toEqual({ attack: 5, damage: '1к6+3' });
    // A longsword is no Monk's weapon: Strength, its own die.
    expect(weaponRoll(sheet(5), 'longsword')).toEqual({ attack: 3, damage: '1к8' });
    // And nobody else's hand grows.
    const rogue = sheet(5, { classes: [{ classId: 'rogue', level: 5 }] });
    expect(weaponRoll(rogue, 'dagger')?.damage).toBe('1к4+3');
  });

  it('strikes twice from the fifth level and moves faster by the table', () => {
    expect(atLevel(sheet(3), 5)).toMatchObject({ attacksPerAction: 2, speedFt: 40 });
    expect(atLevel(sheet(3), 6).speedFt).toBe(45);
    expect(atLevel(sheet(3), 10).speedFt).toBe(50);
    expect(atLevel(sheet(3), 18).speedFt).toBe(60);
    // d8: five a level, Constitution +2.
    expect(atLevel(sheet(3), 4).hitPoints.max).toBe(24 + 7);
  });
});
