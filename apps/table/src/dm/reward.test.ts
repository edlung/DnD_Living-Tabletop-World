import { describe, expect, it } from 'vitest';

import { coinsEach } from './reward.ts';

describe('the coins a reward line gives each hero', () => {
  it('reads «по 50 золотых монет каждому герою»', () => {
    expect(
      coinsEach('Благодарность барона Велмора: по 50 золотых монет каждому герою и право проезда.'),
    ).toEqual({ coin: 'gp', n: 50 });
    expect(coinsEach('По 20 см на брата')).toEqual({ coin: 'sp', n: 20 });
    expect(coinsEach('по 3 платиновых')).toEqual({ coin: 'pp', n: 3 });
  });

  it('names none for a line with no coins', () => {
    expect(coinsEach('Ника Ветрогонка — друг при баронском дворе.')).toBeNull();
    expect(coinsEach('по 2 зелья лечения каждому')).toBeNull();
    expect(coinsEach('по 0 зм')).toBeNull();
  });
});
