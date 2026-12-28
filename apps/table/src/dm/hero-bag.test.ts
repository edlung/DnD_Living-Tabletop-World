import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Hero } from '../data.ts';
import {
  bagGifts,
  bagIsEmpty,
  bagOf,
  countCoins,
  diceOf,
  dieRefusal,
  nightBefore,
  purseWords,
  putInBag,
  sentFromBag,
  spendDie,
  takeFromBag,
  wholeDice,
} from './hero-bag.ts';
import { healthOf, keepByMaster } from './hero-health.ts';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => void kept.set(key, value),
  removeItem: (key: string) => void kept.delete(key),
});

const book = { id: 'book' };
const hero = {
  key: 'finn',
  name: 'Финн',
  sheet: {
    classes: [{ classId: 'fighter', level: 3 }],
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 12, cha: 10 },
    hitPoints: { max: 28 },
  },
} as unknown as Hero;
const hurt = (hp: number) => {
  keepByMaster(book, { finn: { hp, max: 28, temp: 0, manual: true } });
};

afterEach(() => {
  kept.clear();
});

describe('what the book keeps for a hero without a phone', () => {
  it('adds coins of every kind and spends no more than there is', () => {
    putInBag(book, 'finn', { coins: { coin: 'gp', n: 12 } });
    countCoins(book, 'finn', 'sp', 3);
    expect(purseWords(bagOf(book, 'finn'))).toBe('12 зм, 3 см');
    expect(countCoins(book, 'finn', 'gp', -5)).toBe(7);
    expect(countCoins(book, 'finn', 'gp', -50)).toBe(0);
    expect(bagIsEmpty(bagOf(book, 'other'))).toBe(true);
  });

  it('hands everything to a phone, one gift after another, and loses none that did not arrive', () => {
    putInBag(book, 'finn', {
      coins: { coin: 'gp', n: 12 },
      found: { name: 'Ключ', note: 'тёплый' },
      handout: { title: 'Билет', text: 'Рейс завтра' },
    });
    const [coins, key, letter] = bagGifts(book, 'finn');
    expect(coins?.coins).toEqual({ coin: 'gp', n: 12 });
    expect(key?.found).toEqual({ name: 'Ключ', note: 'тёплый' });
    expect(letter?.handout?.title).toBe('Билет');
    if (coins) sentFromBag(book, 'finn', coins);
    if (key) sentFromBag(book, 'finn', key);
    expect(bagGifts(book, 'finn')).toEqual([letter]);
    if (letter) takeFromBag(book, 'finn', letter.id);
    expect(bagIsEmpty(bagOf(book, 'finn'))).toBe(true);
  });
});

describe('an hour by the fire', () => {
  it('spends a hit die of a wounded hero, never of a whole or a fallen one', () => {
    expect(dieRefusal(book, hero)).toBe('хиты полные');
    hurt(0);
    expect(dieRefusal(book, hero)).toBe('без сознания');
    hurt(5);
    const thrown = spendDie(book, hero);
    expect(thrown?.die).toBeGreaterThanOrEqual(1);
    expect(thrown?.die).toBeLessThanOrEqual(10);
    expect(thrown?.healed).toBe((thrown?.die ?? 0) + 2);
    expect(healthOf(book, hero).hp).toBe(5 + (thrown?.healed ?? 0));
    expect(diceOf(book, hero)).toEqual({ sides: 10, total: 3, left: 2 });
  });

  it('takes the number of a player’s own die, and refuses one the die does not have', () => {
    hurt(5);
    for (const slip of [0, 11, 14, -3, 2.5]) expect(spendDie(book, hero, slip)).toBeNull();
    expect(diceOf(book, hero).left).toBe(3);
    expect(healthOf(book, hero).hp).toBe(5);
    expect(spendDie(book, hero, 7)).toMatchObject({ die: 7, healed: 9, hp: 14 });
    expect(diceOf(book, hero).left).toBe(2);
  });

  it('has as many dice as the hero has levels, and a night brings them back', () => {
    for (let i = 0; i < 3; i += 1) {
      hurt(1);
      expect(spendDie(book, hero)).not.toBeNull();
    }
    hurt(1);
    expect(spendDie(book, hero)).toBeNull();
    const back = nightBefore(book);
    wholeDice(book);
    hurt(28);
    expect(diceOf(book, hero).left).toBe(3);
    // Called by mistake, the night gives back the wounds and the spent dice.
    back();
    expect(diceOf(book, hero).left).toBe(0);
    expect(healthOf(book, hero).hp).toBe(1);
  });
});
