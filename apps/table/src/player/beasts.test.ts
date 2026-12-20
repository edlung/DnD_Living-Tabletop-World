import { describe, expect, it } from 'vitest';

import { BEASTS, beastsAt, formsKnown } from './beasts.ts';

describe('the Druid’s beast forms', () => {
  it('follow the Beast Shapes table: the rating, flying, how many are known', () => {
    expect(beastsAt(1)).toEqual([]);
    const at2 = beastsAt(2).map((b) => b.id);
    expect(at2).toEqual(expect.arrayContaining(['rat', 'spider', 'riding-horse', 'wolf']));
    expect(at2).not.toContain('hawk');
    expect(at2).not.toContain('black-bear');
    expect(beastsAt(4).map((b) => b.id)).toEqual(expect.arrayContaining(['black-bear', 'ape']));
    expect(beastsAt(4).map((b) => b.id)).not.toContain('brown-bear');
    expect(beastsAt(8).map((b) => b.id)).toEqual(
      expect.arrayContaining(['hawk', 'brown-bear', 'dire-wolf']),
    );
    expect([2, 4, 8].map(formsKnown)).toEqual([4, 6, 8]);
  });

  it('carry the SRD 5.2.1 numbers as written', () => {
    const wolf = BEASTS.find((b) => b.id === 'wolf');
    expect(wolf).toMatchObject({ cr: 0.25, ac: 12, speed: '40 фт' });
    expect(wolf?.attacks[0]).toMatchObject({ bonus: 4, damage: '1к6+2' });
    expect(BEASTS.find((b) => b.id === 'brown-bear')?.attacks.map((a) => a.damage)).toEqual([
      '1к8+3',
      '1к4+3',
    ]);
    for (const beast of BEASTS)
      for (const attack of beast.attacks)
        expect(attack.damage, beast.id).toMatch(/^(\d+|\d+к\d+(\+\d+)?)$/);
  });
});
