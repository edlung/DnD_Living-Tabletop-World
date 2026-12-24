import { describe, expect, it } from 'vitest';

import type { Sheet } from '../data.ts';
import { featuresAt } from './features.ts';
import {
  endShortRest,
  gainTemp,
  heal,
  hitDice,
  hitDieRefusal,
  longRest,
  markUse,
  nudge,
  spendHitDie,
  takeDamage,
  usesLeft,
  type Kept,
} from './hero-state.ts';

const sheet = (classId: string, level: number, over: Partial<Sheet> = {}): Sheet => ({
  classes: [{ classId, level }],
  abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 16, cha: 8 },
  hitPoints: { max: 30, current: 30 },
  armorClass: 16,
  speedFt: 30,
  savingThrows: ['str', 'con'],
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: [] },
  spellcasting: [],
  ...over,
});

const full: Kept = { hp: 30, slots: [], max: 30 };

describe('hit points by a number (offline Stage 1350)', () => {
  it('takes temporary hit points first, then hit points', () => {
    const withTemp = gainTemp(full, 5);
    expect(takeDamage(withTemp, 30, 3)).toMatchObject({ hp: 30, temp: 2 });
    expect(takeDamage(withTemp, 30, 8)).toMatchObject({ hp: 27, temp: 0 });
  });

  it('does not add temporary hit points up', () => {
    expect(gainTemp(gainTemp(full, 5), 3).temp).toBe(5);
    expect(gainTemp(gainTemp(full, 3), 7).temp).toBe(7);
  });

  it('at 0 a hit is a failed death save, a critical two', () => {
    const down: Kept = { ...full, hp: 0 };
    expect(takeDamage(down, 30, 4).saves).toEqual({ ok: 0, fail: 1 });
    expect(takeDamage(down, 30, 4, true).saves).toEqual({ ok: 0, fail: 2 });
  });

  it('kills at once when what is left over reaches the maximum', () => {
    expect(takeDamage({ ...full, hp: 10 }, 30, 40).saves).toEqual({ ok: 0, fail: 3 });
    expect(takeDamage({ ...full, hp: 10 }, 30, 39).saves ?? { ok: 0, fail: 0 }).toEqual({
      ok: 0,
      fail: 0,
    });
  });

  it('heals up to the maximum and ends the dying', () => {
    const dying: Kept = { ...full, hp: 0, saves: { ok: 1, fail: 2 } };
    expect(heal(dying, 30, 7)).toMatchObject({ hp: 7, saves: { ok: 0, fail: 0 } });
    expect(heal({ ...full, hp: 25 }, 30, 99).hp).toBe(30);
  });

  it('ignores nothing and nonsense', () => {
    expect(takeDamage(full, 30, 0)).toBe(full);
    expect(heal(full, 30, Number.NaN)).toBe(full);
    expect(takeDamage(full, 30, -5)).toBe(full);
  });

  it('a «−» on the card spends temporary hit points first', () => {
    expect(nudge(gainTemp(full, 2), 30, -1)).toMatchObject({ hp: 30, temp: 1 });
    expect(nudge({ ...full, hp: 20 }, 30, 1).hp).toBe(21);
  });
});

describe('rests (SRD 5.2.1)', () => {
  const fighter = sheet('fighter', 3);

  it('counts Hit Point Dice by level and the class’s die', () => {
    expect(hitDice(fighter, full)).toEqual({ sides: 10, left: 3, total: 3 });
    expect(hitDice(sheet('wizard', 5), { ...full, hitDice: 2 })).toEqual({
      sides: 6,
      left: 3,
      total: 5,
    });
  });

  it('a Hit Point Die heals the roll plus Constitution, at least 1, up to the maximum', () => {
    const hurt: Kept = { ...full, hp: 10 };
    expect(spendHitDie(fighter, hurt, 30, 6)).toMatchObject({
      healed: 8,
      kept: { hp: 18, hitDice: 1 },
    });
    const weak = sheet('fighter', 3, { abilities: { ...fighter.abilities, con: 6 } });
    expect(spendHitDie(weak, hurt, 30, 1).healed).toBe(1);
    expect(spendHitDie(fighter, { ...full, hp: 28 }, 30, 10).healed).toBe(2);
  });

  it('refuses a Hit Point Die at full, at 0 and with none left', () => {
    expect(hitDieRefusal(fighter, full, 30)).toMatch(/полные/);
    expect(hitDieRefusal(fighter, { ...full, hp: 0 }, 30)).toMatch(/сознания/);
    expect(hitDieRefusal(fighter, { ...full, hp: 5, hitDice: 3 }, 30)).toMatch(/кончились/);
    expect(hitDieRefusal(fighter, { ...full, hp: 5 }, 30)).toBeNull();
  });

  it('a Short Rest gives back one Second Wind and every Action Surge', () => {
    const spent = markUse(markUse(full, 'second-wind', 2), 'action-surge', 1);
    const after = endShortRest(fighter, spent);
    expect(usesLeft(after, 'second-wind', 2)).toBe(1);
    expect(usesLeft(after, 'action-surge', 1)).toBe(1);
  });

  it('a Short Rest leaves a long-rest feature spent', () => {
    const wizard = sheet('wizard', 3);
    const spent = markUse(full, 'arcane-recovery', 1);
    expect(usesLeft(endShortRest(wizard, spent), 'arcane-recovery', 1)).toBe(0);
  });

  it('a Long Rest gives everything back but keeps Heroic Inspiration', () => {
    const tired: Kept = {
      hp: 4,
      slots: [2, 1],
      max: 30,
      temp: 6,
      hitDice: 3,
      uses: { 'second-wind': 2 },
      saves: { ok: 1, fail: 1 },
      inspired: true,
    };
    expect(longRest(tired, 30)).toEqual({
      hp: 30,
      slots: [],
      max: 30,
      saves: { ok: 0, fail: 0 },
      temp: 0,
      hitDice: 0,
      uses: {},
      inspired: true,
      exhaustion: 0,
      conditions: [],
      concentrating: false,
    });
    expect(longRest({ ...tired, inspired: false }, 30).inspired).toBe(false);
  });

  it('a Long Rest takes one level of Exhaustion and the Unconscious, keeps the rest', () => {
    const after = longRest(
      { ...full, hp: 0, exhaustion: 3, conditions: ['unconscious', 'poisoned'], coins: { gp: 7 } },
      30,
    );
    expect(after).toMatchObject({
      hp: 30,
      exhaustion: 2,
      conditions: ['poisoned'],
      coins: { gp: 7 },
    });
  });

  it('a mark pressed again gives the use back', () => {
    expect(markUse(markUse(full, 'second-wind', 1), 'second-wind', 0).uses).toEqual({});
  });
});

describe('class features at a level (SRD 5.2.1)', () => {
  const ids = (s: Sheet) => featuresAt(s).map((f) => f.id);

  it('a Fighter’s Second Wind and Action Surge grow with the level', () => {
    const at = (level: number, id: string) =>
      featuresAt(sheet('fighter', level)).find((f) => f.id === id)?.uses?.max;
    expect([at(1, 'second-wind'), at(4, 'second-wind'), at(10, 'second-wind')]).toEqual([2, 3, 4]);
    expect(at(1, 'action-surge')).toBeUndefined();
    expect([at(2, 'action-surge'), at(17, 'action-surge')]).toEqual([1, 2]);
    expect([at(9, 'indomitable'), at(13, 'indomitable'), at(17, 'indomitable')]).toEqual([1, 2, 3]);
    expect(featuresAt(sheet('fighter', 3)).find((f) => f.id === 'second-wind')?.action).toEqual({
      label: 'Второе дыхание',
      formula: '1к10+3',
      heals: true,
      spends: 'second-wind',
    });
  });

  it('a Rogue’s Sneak Attack dice are half the level, rounded up', () => {
    const sneak = (level: number) =>
      featuresAt(sheet('rogue', level)).find((f) => f.id === 'sneak-attack')?.action?.formula;
    expect([sneak(1), sneak(3), sneak(5), sneak(20)]).toEqual(['1к6', '2к6', '3к6', '10к6']);
    expect(ids(sheet('rogue', 1))).toEqual(['sneak-attack']);
    expect(ids(sheet('rogue', 7))).toContain('reliable-talent');
  });

  it('a Cleric’s Channel Divinity and Divine Spark from level 2', () => {
    expect(ids(sheet('cleric', 1))).toEqual([]);
    const at7 = featuresAt(sheet('cleric', 7));
    expect(at7.find((f) => f.id === 'channel-divinity')?.uses).toEqual({
      max: 3,
      recharge: 'short-one',
    });
    expect(at7.find((f) => f.id === 'divine-spark')?.action).toMatchObject({
      formula: '2к8+3',
      spends: 'channel-divinity',
    });
  });

  it('a Wizard’s Arcane Recovery names half the level, rounded up', () => {
    expect(featuresAt(sheet('wizard', 5))[0]?.text).toContain('до 3 кругов');
  });

  it('another class shows none', () => {
    expect(featuresAt(sheet('artificer', 5))).toEqual([]);
  });
});
