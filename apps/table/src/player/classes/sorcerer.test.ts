import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { featuresAt } from '../features.ts';
import { spellDice, spellsOf } from '../spells.ts';
import { classLine } from '../subclass.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'sorcerer', level }],
    abilities: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 16 },
    hitPoints: { max: 23, current: 23 },
    armorClass: 15,
    speedFt: 30,
    savingThrows: ['con', 'cha'],
    skills: { proficient: ['arcana'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [4, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [{ source: 'sorcerer', ability: 'cha', spells: ['fire-bolt', 'burning-hands'] }],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string) => featuresAt(sheet(level)).find((f) => f.id === id);

describe('the Sorcerer on the card', () => {
  it('has the class’s features at each level, the Draconic Sorcery’s from the third', () => {
    expect(ids(1)).toEqual(['innate-sorcery']);
    expect(ids(3)).toEqual([
      'innate-sorcery',
      'font-of-magic',
      'metamagic',
      'draconic-resilience',
      'draconic-spells',
    ]);
    expect(ids(20)).toEqual([
      'innate-sorcery',
      'font-of-magic',
      'metamagic',
      'draconic-resilience',
      'draconic-spells',
      'elemental-affinity',
      'dragon-wings',
      'dragon-companion',
    ]);
    expect(classLine(sheet(3))).toBe('Чародей, 3 уровень · Драконье чародейство');
  });

  it('has as many Sorcery Points as levels, and the Metamagic of its level', () => {
    expect(feature(3, 'font-of-magic')?.uses).toEqual({ max: 3, recharge: 'long' });
    expect(feature(9, 'font-of-magic')?.uses?.max).toBe(9);
    expect(feature(3, 'font-of-magic')?.text).toContain('3 единицы чародейства');
    expect(feature(5, 'font-of-magic')?.text).toContain('5 единиц чародейства');
    expect(feature(3, 'font-of-magic')?.text).not.toContain('3-й — 5');
    expect(feature(5, 'font-of-magic')?.text).toContain('3-й — 5');
    expect(feature(5, 'font-of-magic')?.text).toContain('возвращает до 2 единиц');
    expect(feature(3, 'innate-sorcery')?.uses).toEqual({ max: 2, recharge: 'long' });
    // Charisma +3: so many dice an Empowered Spell rolls again.
    expect(feature(3, 'metamagic')?.text).toContain('перебросьте до 3 костей');
    expect(feature(3, 'metamagic')?.text).not.toContain('Непреодолимое');
    expect(feature(10, 'metamagic')?.text).toContain('Непреодолимое');
    expect(feature(17, 'metamagic')?.text).toContain('Удвоенное');
  });

  it('grows a hit point a level more than its die gives, from the third level', () => {
    // d6 at its average and Constitution +2: six a level, and the Draconic Resilience's one.
    expect(atLevel(sheet(3), 5).hitPoints.max).toBe(23 + 2 * 7);
    expect(feature(5, 'draconic-resilience')?.text).toContain('Хитов на 5 больше');
    // Below the third level the subclass has not come: at the third all three come at once.
    const young = sheet(1, { hitPoints: { max: 8, current: 8 } });
    expect(atLevel(young, 2).hitPoints.max).toBe(8 + 6);
    expect(atLevel(young, 3).hitPoints.max).toBe(8 + 12 + 3);
  });

  it('has the class’s spells and the dragon’s, cast with Charisma', () => {
    const own = [{ id: 'fire-bolt' }, { id: 'burning-hands' }];
    const at = (level: number) => spellsOf(atLevel(sheet(3), level), own).map((s) => s.id);
    expect(at(3)).toEqual(
      expect.arrayContaining([
        'fire-bolt',
        'ray-of-frost',
        'magic-missile',
        'shield',
        'chromatic-orb',
        'command',
        'alter-self',
        'dragons-breath',
        'scorching-ray',
      ]),
    );
    expect(at(3)).not.toContain('fireball');
    expect(at(5)).toEqual(expect.arrayContaining(['fear', 'fly', 'fireball']));
    expect(atLevel(sheet(3), 5).spellSlots.max.slice(0, 3)).toEqual([4, 3, 2]);
    expect(spellDice(sheet(3), 'chromatic-orb')).toBe('3к8');
    expect(spellDice(sheet(3), 'dragons-breath')).toBe('3к6');
  });
});
