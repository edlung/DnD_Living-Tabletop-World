import { describe, expect, it } from 'vitest';

import {
  attackMode,
  closeCritical,
  concentrationDc,
  coverBonus,
  damageFormula,
  deathSave,
  distanceFt,
  freeCellNear,
  hurtAtZero,
  moveCost,
  outcome,
  reachable,
  speedNow,
} from './rules.ts';

const melee = { kind: 'melee', reachFt: 5 };
const bow = { kind: 'ranged', normalRangeFt: 80, longRangeFt: 320 };

describe('the fight’s arithmetic (SRD 5.2.1)', () => {
  it('counts squares of 5 feet, a diagonal as one', () => {
    expect(distanceFt({ x: 0, y: 0 }, { x: 3, y: 2 })).toBe(15);
    expect(distanceFt({ x: 4, y: 4 }, { x: 4, y: 5 })).toBe(5);
  });

  it('says hit, miss or critical against armour class', () => {
    expect(outcome(15, null, 15)).toBe('hit');
    expect(outcome(14, null, 15)).toBe('miss');
    expect(outcome(30, 'one', 10)).toBe('miss');
    expect(outcome(3, 'twenty', 25)).toBe('critical');
  });

  it('doubles the dice of a critical hit, not the bonus', () => {
    expect(damageFormula({ count: 1, sides: 4, bonus: 1 })).toBe('1к4+1');
    expect(damageFormula({ count: 2, sides: 6, bonus: -1 }, true)).toBe('4к6-1');
  });

  it('gives advantage and disadvantage from conditions, and cancels them', () => {
    const plain = { attack: melee, attacker: [], target: [], distance: 5, enemyClose: false };
    expect(attackMode(plain).mode).toBeNull();
    expect(attackMode({ ...plain, target: [{ id: 'restrained', rounds: 1 }] }).mode).toBe(
      'advantage',
    );
    expect(attackMode({ ...plain, attacker: [{ id: 'poisoned', rounds: null }] }).mode).toBe(
      'disadvantage',
    );
    const both = attackMode({
      ...plain,
      attacker: [{ id: 'poisoned', rounds: null }],
      target: [{ id: 'blinded', rounds: 2 }],
    });
    expect(both.mode).toBeNull();
    expect(both.reasons).toHaveLength(2);
  });

  it('reads a prone target by distance', () => {
    const prone = [{ id: 'prone' as const, rounds: null }];
    expect(
      attackMode({ attack: melee, attacker: [], target: prone, distance: 5, enemyClose: false })
        .mode,
    ).toBe('advantage');
    expect(
      attackMode({ attack: bow, attacker: [], target: prone, distance: 30, enemyClose: false })
        .mode,
    ).toBe('disadvantage');
  });

  it('knows reach and range', () => {
    const far = attackMode({
      attack: melee,
      attacker: [],
      target: [],
      distance: 10,
      enemyClose: false,
    });
    expect(far.outOfReach).toBe(true);
    const long = attackMode({
      attack: bow,
      attacker: [],
      target: [],
      distance: 100,
      enemyClose: false,
    });
    expect(long).toMatchObject({ outOfReach: false, mode: 'disadvantage' });
    const close = attackMode({
      attack: bow,
      attacker: [],
      target: [],
      distance: 20,
      enemyClose: true,
    });
    expect(close.mode).toBe('disadvantage');
    expect(
      attackMode({ attack: bow, attacker: [], target: [], distance: 330, enemyClose: false })
        .outOfReach,
    ).toBe(true);
  });

  it('makes a close hit on the paralysed critical', () => {
    expect(closeCritical([{ id: 'paralyzed', rounds: 1 }], 5)).toBe(true);
    expect(closeCritical([{ id: 'paralyzed', rounds: 1 }], 10)).toBe(false);
    expect(closeCritical([{ id: 'prone', rounds: 1 }], 5)).toBe(false);
  });

  it('gives cover by its level', () => {
    expect(coverBonus('half')).toBe(2);
    expect(coverBonus('three-quarters')).toBe(5);
    expect(coverBonus(undefined)).toBe(0);
  });

  it('sets concentration’s difficulty at half the damage, at least 10', () => {
    expect(concentrationDc(7)).toBe(10);
    expect(concentrationDc(31)).toBe(15);
    expect(concentrationDc(90)).toBe(30);
  });

  it('stops a creature that is grappled', () => {
    expect(speedNow(30, [{ id: 'grappled', rounds: null }])).toBe(0);
    expect(speedNow(30, [{ id: 'poisoned', rounds: null }])).toBe(30);
  });

  it('moves around enemies and pays double in difficult ground', () => {
    const ground = { width: 5, height: 1, difficult: [{ x: 2, y: 0 }], blocked: [], taken: [] };
    const cells = reachable({ x: 0, y: 0 }, 15, ground).map((c) => c.x);
    expect(cells.sort()).toEqual([1, 2]);
    const walled = {
      width: 3,
      height: 3,
      difficult: [],
      blocked: [
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 1, y: 2 },
      ],
      taken: [],
    };
    expect(reachable({ x: 0, y: 1 }, 30, walled).some((c) => c.x === 2)).toBe(false);
    const friend = { width: 3, height: 1, difficult: [], blocked: [], taken: [{ x: 1, y: 0 }] };
    expect(reachable({ x: 0, y: 0 }, 10, friend)).toEqual([{ x: 2, y: 0 }]);
  });

  it('finds the first free square near a point', () => {
    expect(freeCellNear({ x: 1, y: 1 }, 3, 3, [{ x: 1, y: 1 }])).not.toEqual({ x: 1, y: 1 });
    expect(freeCellNear({ x: 0, y: 0 }, 3, 3, [])).toEqual({ x: 0, y: 0 });
  });

  it('counts death saving throws', () => {
    const none = { ok: 0, fail: 0 };
    expect(deathSave(none, 10)).toEqual({ saves: { ok: 1, fail: 0 }, state: 'dying' });
    expect(deathSave(none, 9)).toEqual({ saves: { ok: 0, fail: 1 }, state: 'dying' });
    expect(deathSave({ ok: 1, fail: 2 }, 1)).toEqual({ saves: { ok: 1, fail: 3 }, state: 'dead' });
    expect(deathSave({ ok: 2, fail: 0 }, 15).state).toBe('stable');
    expect(deathSave({ ok: 2, fail: 2 }, 20)).toEqual({ saves: none, state: 'up' });
    expect(hurtAtZero({ ok: 1, fail: 0 }, true)).toEqual({ ok: 1, fail: 2 });
  });
});

it('charges difficult ground on the cheapest legal path including a detour', () => {
  const from = { x: 0, y: 0 },
    to = { x: 2, y: 0 };
  const ground = { width: 3, height: 1, difficult: [{ x: 1, y: 0 }], blocked: [], taken: [] };
  expect(moveCost(from, to, ground)).toBe(15);
  expect(moveCost(from, to, { ...ground, height: 2 })).toBe(10);
  expect(moveCost(from, to, { ...ground, height: 2, blocked: [{ x: 1, y: 1 }] })).toBe(15);
});
