import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { featuresAt } from '../features.ts';
import { classLine } from '../subclass.ts';
import { rageDamage } from './barbarian.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'barbarian', level }],
    abilities: { str: 16, dex: 14, con: 16, int: 8, wis: 12, cha: 10 },
    hitPoints: { max: 35, current: 35 },
    armorClass: 15,
    speedFt: 30,
    savingThrows: ['str', 'con'],
    skills: { proficient: ['athletics'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [0, 0, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string, more: Partial<Sheet> = {}) =>
  featuresAt(sheet(level, more)).find((f) => f.id === id);

describe('the Barbarian on the card', () => {
  it('has the class’s features at each level, the subclass’s from the third', () => {
    expect(ids(1)).toEqual(['rage']);
    expect(ids(2)).toEqual(['rage', 'danger-sense', 'reckless-attack']);
    expect(ids(3)).toEqual([
      'rage',
      'danger-sense',
      'reckless-attack',
      'primal-knowledge',
      'frenzy',
    ]);
    expect(ids(20)).toEqual([
      'rage',
      'danger-sense',
      'reckless-attack',
      'primal-knowledge',
      'feral-instinct',
      'instinctive-pounce',
      'brutal-strike',
      'relentless-rage',
      'persistent-rage',
      'indomitable-might',
      'frenzy',
      'mindless-rage',
      'retaliation',
      'intimidating-presence',
    ]);
    expect(classLine(sheet(3))).toBe('Варвар, 3 уровень · Путь берсерка');
    expect(classLine(sheet(2))).toBe('Варвар, 2 уровень');
  });

  it('counts the rages and what a rage adds by the class’s table', () => {
    const uses = (level: number) => feature(level, 'rage')?.uses;
    expect(uses(1)).toEqual({ max: 2, recharge: 'short-one' });
    expect(uses(3)?.max).toBe(3);
    expect(uses(6)?.max).toBe(4);
    expect(uses(12)?.max).toBe(5);
    expect(uses(17)?.max).toBe(6);
    expect([1, 8, 9, 15, 16, 20].map(rageDamage)).toEqual([2, 2, 3, 3, 4, 4]);
    expect(feature(9, 'rage')?.text).toContain('+3 к урону оружием на Силе');
  });

  it('rolls the Berserker’s frenzy and the brutal strike with the hero’s numbers', () => {
    expect(feature(3, 'frenzy')?.action).toEqual({
      label: 'Бешенство',
      formula: '2к6',
      combat: true,
    });
    expect(feature(16, 'frenzy')?.action?.formula).toBe('4к6');
    expect(feature(9, 'brutal-strike')?.action?.formula).toBe('1к10');
    expect(feature(17, 'brutal-strike')?.action?.formula).toBe('2к10');
    expect(feature(13, 'brutal-strike')?.text).toContain('Ошеломляющий удар');
    expect(feature(11, 'relentless-rage')?.text).toContain('у вас 22 хитов');
    // Strength 16: the save is 8 + 3 + the proficiency of the fourteenth level.
    expect(feature(14, 'intimidating-presence')?.text).toContain('Сл 16');
    expect(feature(18, 'indomitable-might')?.text).toContain('берите 16');
    expect(feature(3, 'frenzy')?.from).toBe('Путь берсерка');
  });

  it('names the rage in the tone of a book without arms', () => {
    expect(feature(3, 'rage', { plain: true })?.name).toBe('Напор');
    expect(feature(3, 'frenzy', { plain: true })?.name).toBe('Разгон');
    expect(feature(3, 'frenzy', { plain: true })?.text).toContain(
      'Пока вы в напоре и бьёте «Безоглядный удар»',
    );
    expect(feature(3, 'primal-knowledge', { plain: true })?.text).not.toContain('ярост');
    const all = featuresAt(sheet(20, { plain: true }))
      .map((f) => `${f.name} ${f.text}`)
      .join(' ');
    expect(all).not.toMatch(/ярост|Ярост|бешен|Бешен|Жесток/);
  });

  it('strikes twice and runs faster from the fifth level', () => {
    const fifth = atLevel(sheet(3), 5);
    expect(fifth.attacksPerAction).toBe(2);
    expect(fifth.speedFt).toBe(40);
    // d12: seven a level, Constitution +3.
    expect(fifth.hitPoints.max).toBe(35 + 2 * 10);
    expect(atLevel(sheet(3), 4)).toMatchObject({ attacksPerAction: 1, speedFt: 30 });
    // Risen once already: the speed is not added twice.
    expect(atLevel(sheet(5, { speedFt: 40 }), 7).speedFt).toBe(40);
  });
});
