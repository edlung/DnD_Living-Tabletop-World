import { describe, expect, it } from 'vitest';

import {
  TARGET,
  balanced,
  diceNear,
  foeDamage,
  gauge,
  heroDamage,
  heroHp,
  hitChance,
  type HeroLike,
  type Stats,
} from './balance.ts';

const hero = (
  classId: string,
  abilities: [number, number, number, number, number, number],
  armorClass: number,
  max: number,
  weapons: string[],
): HeroLike => ({
  sheet: {
    classes: [{ classId, level: 3 }],
    abilities: {
      str: abilities[0],
      dex: abilities[1],
      con: abilities[2],
      int: abilities[3],
      wis: abilities[4],
      cha: abilities[5],
    },
    armorClass,
    hitPoints: { max },
  },
  weapons: weapons.map((id) => ({ id })),
});
const fighter = hero('fighter', [16, 12, 16, 10, 12, 10], 18, 31, ['longsword', 'handaxe']);
const rogue = hero('rogue', [10, 16, 14, 14, 12, 12], 14, 24, ['rapier', 'shortbow']);
const cleric = hero('cleric', [12, 12, 14, 10, 16, 14], 16, 24, ['mace']);
const wizard = hero('wizard', [8, 14, 14, 16, 12, 12], 12, 20, ['quarterstaff']);

const foe = (max: number, bonus: number, count: number, sides: number, plus: number): Stats => ({
  armorClass: 12,
  hitPoints: { max, current: max },
  attacksPerAction: 1,
  attacks: [
    {
      name: 'Удар',
      kind: 'melee',
      bonus,
      damage: { count, sides, bonus: plus, type: 'bludgeoning' },
    },
  ],
});

describe('the count’s parts', () => {
  it('knows the chance to hit: a 1 misses, a 20 hits', () => {
    expect(hitChance(5, 15)).toBeCloseTo(0.55);
    expect(hitChance(0, 30)).toBe(0.05);
    expect(hitChance(20, 5)).toBe(0.95);
  });

  it('raises a hero’s hit points by the class’s die and Constitution', () => {
    expect(heroHp(fighter, 3)).toBe(31);
    expect(heroHp(fighter, 5)).toBe(31 + 2 * (6 + 3));
    expect(heroHp(wizard, 4)).toBe(20 + 4 + 2);
  });

  it('counts more damage at a higher level and less against better armour', () => {
    for (const one of [fighter, rogue, cleric, wizard]) {
      expect(heroDamage(one, 5, 13, 3)).toBeGreaterThan(heroDamage(one, 3, 13, 3));
      expect(heroDamage(one, 3, 17, 3)).toBeLessThan(heroDamage(one, 3, 12, 3));
    }
    // A fighter's second attack from the fifth level about doubles the blow.
    expect(heroDamage(fighter, 5, 13, 1) / heroDamage(fighter, 4, 13, 1)).toBeGreaterThan(1.6);
  });

  it('writes dice near an average with the attack’s own die', () => {
    const near = (average: number, sides: number) => {
      const d = diceNear(average, sides);
      return (d.count * (d.sides + 1)) / 2 + d.bonus;
    };
    for (const [average, sides] of [
      [3, 4],
      [5.5, 4],
      [8, 6],
      [13, 8],
      [22, 10],
    ] as const)
      expect(Math.abs(near(average, sides) - average)).toBeLessThanOrEqual(1);
    expect(diceNear(2, 6)).toEqual({ count: 1, sides: 4, bonus: 0 });
    expect(diceNear(9, 2).sides).toBe(4);
  });

  it('counts a foe by its strongest attack', () => {
    const two = { ...foe(10, 4, 1, 6, 2), attacksPerAction: 2 };
    expect(foeDamage(two, 14)).toBeCloseTo(2 * 0.55 * 5.5);
  });
});

const at = (made: { foes: Record<string, Stats> }, key: string): Stats => {
  const stats = made.foes[key];
  if (!stats) throw new Error(`no foe ${key}`);
  return stats;
};

describe('a fight counted for its party', () => {
  const written = {
    keeper: foe(10, 3, 1, 4, 1),
    helper: foe(10, 3, 1, 4, 1),
    chief: foe(22, 4, 1, 6, 2),
  };

  it('was no fight at all as the editions wrote it', () => {
    expect(
      gauge([fighter, rogue, wizard], 3, Object.values(written), 'ordinary').loss,
    ).toBeLessThan(10);
  });

  it('costs an ordinary fight’s third and a final fight’s better half, whoever plays', () => {
    const parties = [
      [fighter, rogue, wizard],
      [fighter, rogue, cleric, wizard],
      [fighter, fighter, rogue, rogue, cleric, cleric, wizard, wizard],
    ];
    for (const party of parties)
      for (const level of [3, 4, 5, 6])
        for (const kind of ['ordinary', 'final'] as const) {
          const made = balanced(party, level, written, kind);
          expect(Math.abs(made.gauge.loss - TARGET[kind].loss * 100)).toBeLessThanOrEqual(6);
          expect(Math.abs(made.gauge.rounds - TARGET[kind].rounds)).toBeLessThanOrEqual(0.3);
          expect(made.gauge).toMatchObject({ kind, level, heroes: party.length });
        }
  });

  it('keeps the foes who they are, and no blow fells the weakest hero', () => {
    const party = [fighter, rogue, wizard];
    const made = balanced(party, 3, written, 'ordinary');
    expect(Object.keys(made.foes)).toEqual(['keeper', 'helper', 'chief']);
    for (const [key, stats] of Object.entries(made.foes)) {
      expect(stats.attacks.map((a) => a.name)).toEqual(
        written[key as 'keeper'].attacks.map((a) => a.name),
      );
      expect(stats.armorClass).toBeGreaterThanOrEqual(12);
      expect(stats.hitPoints.current).toBe(stats.hitPoints.max);
      for (const attack of stats.attacks) {
        const blow = (attack.damage.count * (attack.damage.sides + 1)) / 2 + attack.damage.bonus;
        expect(blow).toBeLessThanOrEqual(20 * 0.5);
        expect(attack.bonus).toBe(4);
      }
    }
    // The chief had more hit points than a keeper, and still has.
    expect(at(made, 'chief').hitPoints.max).toBeGreaterThan(at(made, 'keeper').hitPoints.max);
  });

  it('gives the leader a move, and the book’s last fight’s leader two', () => {
    const ordinary = balanced([fighter, rogue, wizard], 3, written, 'ordinary');
    expect(at(ordinary, 'chief').moves).toHaveLength(1);
    expect(at(ordinary, 'keeper').moves).toBeUndefined();
    const final = balanced([fighter, rogue, wizard], 5, written, 'final');
    expect(at(final, 'chief').moves?.map((m) => m.id)).toEqual(['heavy', 'rally']);
    // «Собраться» gives back a fifth of the hit points the count gave.
    const chief = at(final, 'chief');
    expect(chief.moves?.[1]?.text).toContain(
      `восстанавливает ${String(Math.round(chief.hitPoints.max * 0.2))} хитов`,
    );
    expect(at(final, 'chief').armorClass).toBe(15);
    expect(at(final, 'chief').attacks[0]?.bonus).toBe(7);
    // A foe alone pushes; one that only shoots distracts.
    const alone = balanced([fighter, rogue, wizard], 3, { chief: written.chief }, 'ordinary');
    expect(at(alone, 'chief').moves?.[0]?.id).toBe('shove');
    const archer = {
      ...written.chief,
      attacks: written.chief.attacks.map((attack) => ({ ...attack, kind: 'ranged' })),
    };
    expect(at(balanced([fighter], 3, { archer }, 'ordinary'), 'archer').moves?.[0]?.id).toBe(
      'mark',
    );
  });

  it('leaves a fight with nobody in it as it was', () => {
    expect(balanced([], 3, written, 'ordinary').foes).toEqual(written);
    expect(balanced([fighter], 3, {}, 'ordinary').foes).toEqual({});
  });
});
