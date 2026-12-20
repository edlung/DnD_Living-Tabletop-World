import { describe, expect, it } from 'vitest';

import { askLabel, giftWords, newId, readAsk, readGift, readHurt, readRest } from './hand.ts';

describe('what the DM hands a player', () => {
  it('is read anew: a found thing, coins, a note, a handout — one or several', () => {
    expect(
      readGift({
        id: 'a1b2c3d4',
        found: { name: '  Ключ от   маяка ', note: 'Отдал смотритель', price: 9 },
        coins: { coin: 'gp', n: 15 },
        note: 'Только тебе: ключ тёплый.',
        handout: { title: 'Билет', text: 'Отправление: завтра.' },
        secret: 'no',
      }),
    ).toEqual({
      id: 'a1b2c3d4',
      found: { name: 'Ключ от маяка', note: 'Отдал смотритель' },
      coins: { coin: 'gp', n: 15 },
      note: 'Только тебе: ключ тёплый.',
      handout: { title: 'Билет', text: 'Отправление: завтра.' },
    });
    expect(readGift({ id: 'a1b2c3d4', coins: { coin: 'sp', n: 3 } })).toEqual({
      id: 'a1b2c3d4',
      coins: { coin: 'sp', n: 3 },
    });
  });

  it('drops what is out of range, and a gift of nothing', () => {
    expect(readGift({ id: 'a1b2c3d4' })).toBeNull();
    expect(readGift({ id: 'A1', note: 'x' })).toBeNull();
    expect(readGift({ note: 'x' })).toBeNull();
    expect(readGift({ id: 'a1b2c3d4', coins: { coin: 'dollars', n: 3 } })).toBeNull();
    expect(readGift({ id: 'a1b2c3d4', coins: { coin: 'gp', n: 0 } })).toBeNull();
    expect(readGift({ id: 'a1b2c3d4', coins: { coin: 'gp', n: 2.5 } })).toBeNull();
    expect(readGift({ id: 'a1b2c3d4', note: 'я'.repeat(301) })).toBeNull();
    expect(readGift({ id: 'a1b2c3d4', found: { name: '' } })).toBeNull();
    expect(readGift({ id: 'a1b2c3d4', handout: { title: 'Билет' } })).toBeNull();
    // One good part is kept beside a bad one.
    expect(
      readGift({ id: 'a1b2c3d4', note: 'ок', handout: { title: 'x', text: 'я'.repeat(1501) } }),
    ).toEqual({ id: 'a1b2c3d4', note: 'ок' });
  });

  it('says a gift in a few words', () => {
    const short = (coin: string) => (coin === 'gp' ? 'зм' : coin);
    expect(
      giftWords({ id: 'a1b2c3d4', found: { name: 'Ключ' }, coins: { coin: 'gp', n: 15 } }, short),
    ).toBe('находку «Ключ», 15 зм');
    expect(giftWords({ id: 'a1b2c3d4', note: 'x' }, short)).toBe('записку');
  });

  it('makes ids a card accepts', () => {
    expect(newId()).toMatch(/^[a-z0-9]{12}$/);
    expect(newId()).not.toBe(newId());
  });
});

describe('a roll the DM asks a phone for', () => {
  it('names a check the card knows, and never a difficulty', () => {
    expect(readAsk({ id: 'a1b2c3d4', kind: 'skill', skill: 'perception', dc: 12 })).toEqual({
      id: 'a1b2c3d4',
      kind: 'skill',
      skill: 'perception',
    });
    expect(readAsk({ id: 'a1b2c3d4', kind: 'save', ability: 'dex' })).toEqual({
      id: 'a1b2c3d4',
      kind: 'save',
      ability: 'dex',
    });
    expect(readAsk({ id: 'a1b2c3d4', kind: 'skill', skill: 'hacking' })).toBeNull();
    expect(readAsk({ id: 'a1b2c3d4', kind: 'ability', ability: 'luck' })).toBeNull();
    expect(readAsk({ id: 'a1b2c3d4', kind: 'attack' })).toBeNull();
    expect(readAsk({ kind: 'skill', skill: 'perception' })).toBeNull();
  });

  it('finds the card’s own button by its label', () => {
    expect(askLabel({ id: 'a1b2c3d4', kind: 'skill', skill: 'perception' })).toBe('Внимательность');
    expect(askLabel({ id: 'a1b2c3d4', kind: 'ability', ability: 'str' })).toBe('Проверка: Сила');
    expect(askLabel({ id: 'a1b2c3d4', kind: 'save', ability: 'dex' })).toBe('Спасбросок: Ловкость');
  });
});

describe('a rest the DM calls for the table', () => {
  it('is short or long, and nothing else', () => {
    expect(readRest({ id: 'a1b2c3d4', rest: 'long', hp: 99 })).toEqual({
      id: 'a1b2c3d4',
      rest: 'long',
    });
    expect(readRest({ id: 'a1b2c3d4', rest: 'short' })?.rest).toBe('short');
    expect(readRest({ id: 'a1b2c3d4', rest: 'week' })).toBeNull();
    expect(readRest({ rest: 'long' })).toBeNull();
  });
});

describe('damage the DM’s fight dealt a hero', () => {
  it('is read anew: a whole amount in range, the dealer’s name kept short', () => {
    expect(readHurt({ id: 'a1b2c3d4', amount: 16, by: ' Разбойник  2 ', hp: 3 })).toEqual({
      id: 'a1b2c3d4',
      amount: 16,
      by: 'Разбойник 2',
    });
    expect(readHurt({ id: 'a1b2c3d4', amount: 4 })).toEqual({ id: 'a1b2c3d4', amount: 4 });
    expect(readHurt({ id: 'a1b2c3d4', amount: 4, by: 'я'.repeat(61) })).toEqual({
      id: 'a1b2c3d4',
      amount: 4,
    });
  });

  it('drops an amount that is not a hit', () => {
    for (const amount of [0, -3, 2.5, 1000, '7', null])
      expect(readHurt({ id: 'a1b2c3d4', amount })).toBeNull();
    expect(readHurt({ amount: 5 })).toBeNull();
  });
});
