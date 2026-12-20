import { landOn, solidOf, type DieKind } from '@ltw/dice';
import { describe, expect, it } from 'vitest';

import { physical } from './player/throw-math.ts';
import { fair, MAX_DICE, MAX_GROUP, MAX_MODIFIER, parse, roll, type Sides } from './roll.ts';

/** A source that answers the given words in turn. */
const words = (...list: number[]) => {
  let i = 0;
  return () => list[i++ % list.length] ?? 0;
};

/** The chi-square value past which a fair die is rejected with odds of about 1 in 100,000. */
function critical(df: number): number {
  const z = 4.26;
  const k = 2 / (9 * df);
  return df * (1 - k + z * Math.sqrt(k)) ** 3;
}

describe('fair dice (plan §4.3)', () => {
  it('maps words to faces and draws again above the last whole multiple', () => {
    const limit = Math.floor(0x1_0000_0000 / 6) * 6;
    expect(fair(6, words(0))).toBe(1);
    expect(fair(6, words(5))).toBe(6);
    expect(fair(6, words(limit, limit + 3, 7))).toBe(2);
    expect(fair(20, words(0xffff_ffff, 19))).toBe(20);
  });

  it.each([4, 6, 8, 10, 12, 20, 100] as Sides[])(
    'gives every face of a d%i equally often from the device’s random source',
    (sides) => {
      const per = sides === 100 ? 600 : 3000;
      const counts = new Array<number>(sides).fill(0);
      for (let i = 0; i < sides * per; i += 1) {
        const value = fair(sides);
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(sides);
        counts[value - 1] = (counts[value - 1] ?? 0) + 1;
      }
      const chi = counts.reduce((sum, seen) => sum + (seen - per) ** 2 / per, 0);
      expect(chi).toBeLessThan(critical(sides - 1));
    },
  );

  it('keeps the higher d20 with advantage, the lower with disadvantage, and reads the natural', () => {
    const d20 = (mode: 'advantage' | 'disadvantage', a: number, b: number) =>
      roll(
        { label: 'x', dice: [{ sides: 20, count: 1 }], modifier: 2, mode },
        words(a - 1, b - 1, 5),
      );
    const high = d20('advantage', 4, 20);
    expect(high.dice.map((d) => [d.value, d.dropped])).toEqual([
      [4, true],
      [20, false],
    ]);
    expect(high.total).toBe(22);
    expect(high.natural).toBe('twenty');
    const low = d20('disadvantage', 1, 17);
    expect(low.total).toBe(3);
    expect(low.natural).toBe('one');
  });

  it('adds every die and the modifier; advantage applies to a single d20 only', () => {
    const result = roll(
      {
        label: 'x',
        dice: [
          { sides: 6, count: 2 },
          { sides: 4, count: 1 },
        ],
        modifier: -1,
        mode: 'advantage',
      },
      words(2, 5, 3, 9),
    );
    expect(result.mode).toBeNull();
    expect(result.formula).toBe('2к6 + к4 − 1');
    expect(result.dice.map((d) => d.value)).toEqual([3, 6, 4]);
    expect(result.total).toBe(12);
  });
});

describe('formulas written in the book', () => {
  it('reads Russian and Latin dice, spaces and the minus sign', () => {
    expect(parse('2к6 − 1', 'a')).toMatchObject({ dice: [{ sides: 6, count: 2 }], modifier: -1 });
    expect(parse('1d8+3', 'a')).toMatchObject({ dice: [{ sides: 8, count: 1 }], modifier: 3 });
    expect(parse('к100', 'a').dice).toEqual([{ sides: 100, count: 1 }]);
  });

  it('keeps a throw within what a table throws', () => {
    expect(parse('999к6', 'a').dice).toEqual([{ sides: 6, count: MAX_GROUP }]);
    const two = parse('20к6 + 20к8', 'a').dice;
    expect(two.reduce((n, d) => n + d.count, 0)).toBe(MAX_DICE);
    expect(parse('к20 + 5000', 'a').modifier).toBe(MAX_MODIFIER);
    expect(parse('к20 - 5000', 'a').modifier).toBe(-MAX_MODIFIER);
  });

  it('leaves out a subtracted die and unknown dice, and falls back to a d20', () => {
    expect(parse('-1к6 + 3', 'a')).toMatchObject({ dice: [{ sides: 20, count: 1 }], modifier: 3 });
    expect(parse('1к7', 'a').dice).toEqual([{ sides: 20, count: 1 }]);
  });
});

describe('the picture lands on the value', () => {
  it.each(['d4', 'd6', 'd8', 'd10', 'd12', 'd20'] as DieKind[])(
    'a %s shows every value on whichever slot ends on top',
    (kind) => {
      const solid = solidOf(kind);
      for (let top = 0; top < solid.labels.length; top += 1) {
        for (const value of solid.labels) {
          expect(landOn(solid.labels, top, value)[top]).toBe(value);
        }
      }
    },
  );

  it('throws a d100 as a tens die and a units die that read the value', () => {
    for (let value = 1; value <= 100; value += 1) {
      const [tens, units] = physical({
        id: 'x',
        label: 'x',
        formula: 'к100',
        dice: [{ sides: 100, value }],
        modifier: 0,
        total: value,
        natural: null,
        mode: null,
      });
      expect(tens?.kind).toBe('d10');
      expect(tens?.tens).toBe(true);
      expect(units?.tens).toBe(false);
      const read = (tens?.label ?? 0) * 10 + (units?.label ?? 0);
      expect(read === 0 ? 100 : read).toBe(value);
    }
  });

  it('shows a d10’s 10 as 0, as the die is printed', () => {
    const [die] = physical({
      id: 'x',
      label: 'x',
      formula: 'к10',
      dice: [{ sides: 10, value: 10 }],
      modifier: 0,
      total: 10,
      natural: null,
      mode: null,
    });
    expect(die).toMatchObject({ kind: 'd10', label: 0, shown: '10' });
  });
});
