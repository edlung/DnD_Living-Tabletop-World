import { describe, expect, it } from 'vitest';

import type { Sheet } from '../../data.ts';
import { atLevel } from '../../levels.ts';
import { featuresAt } from '../features.ts';
import { endShortRest, longRest, type Kept } from '../hero-state.ts';
import { spellDice, spellsOf } from '../spells.ts';
import { classLine } from '../subclass.ts';

const sheet = (level: number, more: Partial<Sheet> = {}): Sheet =>
  ({
    classes: [{ classId: 'warlock', level }],
    abilities: { str: 8, dex: 14, con: 14, int: 12, wis: 10, cha: 16 },
    hitPoints: { max: 24, current: 24 },
    armorClass: 13,
    speedFt: 30,
    savingThrows: ['wis', 'cha'],
    skills: { proficient: ['arcana'], expertise: [] },
    attacksPerAction: 1,
    spellSlots: { max: [0, 2, 0, 0, 0, 0, 0, 0, 0], expended: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
    spellcasting: [{ source: 'warlock', ability: 'cha', spells: ['eldritch-blast', 'hex'] }],
    ...more,
  }) as unknown as Sheet;
const ids = (level: number) => featuresAt(sheet(level)).map((f) => f.id);
const feature = (level: number, id: string, more: Partial<Sheet> = {}) =>
  featuresAt(sheet(level, more)).find((f) => f.id === id);

describe('the Warlock on the card', () => {
  it('has the class’s features at each level, the Fiend Patron’s from the third', () => {
    expect(ids(1)).toEqual(['eldritch-invocations', 'pact-magic']);
    expect(ids(3)).toEqual([
      'eldritch-invocations',
      'pact-magic',
      'magical-cunning',
      'dark-ones-blessing',
      'fiend-spells',
    ]);
    expect(ids(20)).toEqual([
      'eldritch-invocations',
      'pact-magic',
      'magical-cunning',
      'contact-patron',
      'mystic-arcanum',
      'dark-ones-blessing',
      'fiend-spells',
      'dark-ones-own-luck',
      'fiendish-resilience',
      'hurl-through-hell',
    ]);
    expect(classLine(sheet(3))).toBe('Колдун, 3 уровень · Покровитель-исчадие');
  });

  it('has as many invocations as the class’s table gives', () => {
    const count = (level: number) =>
      (feature(level, 'eldritch-invocations')?.text.match(/ — /g) ?? []).length;
    expect([1, 2, 5, 7, 9, 12, 15, 18].map(count)).toEqual([1, 3, 5, 6, 7, 8, 9, 10]);
    expect(feature(3, 'eldritch-invocations')?.text).toContain('Мучительный взрыв');
  });

  it('casts with the pact’s slots: all of one circle, back after a short rest', () => {
    expect(atLevel(sheet(3), 5).spellSlots.max).toEqual([0, 0, 2, 0, 0, 0, 0, 0, 0]);
    expect(atLevel(sheet(3), 11).spellSlots.max).toEqual([0, 0, 0, 0, 3, 0, 0, 0, 0]);
    expect(feature(3, 'pact-magic')?.text).toContain('2 ячейки договора, 2-го круга');
    expect(feature(1, 'pact-magic')?.text).toContain('1 ячейка договора, 1-го круга');
    expect(feature(11, 'magical-cunning')?.text).toContain('2 из потраченных');
    const spent: Kept = { hp: 20, slots: [0, 2], max: 24, uses: { 'magical-cunning': 1 } };
    expect(endShortRest(sheet(3), spent)).toMatchObject({
      slots: [],
      uses: { 'magical-cunning': 1 },
    });
    expect(longRest(spent, 24)).toMatchObject({ slots: [], uses: {} });
    // Another class's slots wait for the Long Rest.
    const wizard = sheet(3, { classes: [{ classId: 'wizard', level: 3 }] });
    expect(endShortRest(wizard, spent).slots).toEqual([0, 2]);
  });

  it('blasts in beams, with its Charisma from the second level', () => {
    expect(spellDice(sheet(1), 'eldritch-blast')).toBe('1к10');
    expect(spellDice(sheet(3), 'eldritch-blast')).toBe('1к10+3');
    // More beams from the fifth level, not more dice.
    expect(spellDice(sheet(5), 'eldritch-blast')).toBe('1к10+3');
    // Another cantrip grows in dice and takes no Charisma.
    expect(spellDice(sheet(5), 'poison-spray')).toBe('2к12');
    expect(spellDice(sheet(3), 'hex')).toBe('1к6');
    expect(spellDice(sheet(3), 'hellish-rebuke')).toBe('2к10');
  });

  it('has the class’s spells and the patron’s; the patron speaks plainly in a book without arms', () => {
    const own = [{ id: 'eldritch-blast' }, { id: 'hex' }];
    const at = (level: number) => spellsOf(atLevel(sheet(3), level), own).map((s) => s.id);
    expect(at(3)).toEqual(
      expect.arrayContaining([
        'eldritch-blast',
        'hex',
        'hellish-rebuke',
        'burning-hands',
        'command',
        'scorching-ray',
        'suggestion',
      ]),
    );
    expect(at(3)).not.toContain('fireball');
    expect(at(5)).toEqual(expect.arrayContaining(['fireball', 'stinking-cloud', 'counterspell']));
    // Charisma +3 and the level.
    expect(feature(3, 'dark-ones-blessing')?.text).toContain('получаете 6 временных хитов');
    expect(feature(3, 'dark-ones-blessing', { plain: true })?.name).toBe(
      'Благословение покровителя',
    );
    expect(feature(6, 'dark-ones-own-luck')).toMatchObject({
      uses: { max: 3, recharge: 'long' },
      action: { formula: '1к10', spends: 'dark-ones-own-luck' },
    });
  });
});
