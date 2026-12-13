import { describe, expect, it } from 'vitest';
import { passagesForThrow, takeForDice } from './recorded-dice.ts';

describe('the Lighthouse microphone recordings', () => {
  it('matches single dice, advantage, percentile dice and the four dice of character creation', () => {
    const choose = (...sides: number[]) => takeForDice(sides.map((side) => ({ sides: side })));
    expect(choose()).toBeNull();
    for (const sides of [4, 6, 8, 10, 12, 20]) expect(choose(sides)).toBe('1d' + String(sides));
    expect(choose(20, 20)).toBe('2d20');
    expect(choose(100)).toBe('2d10');
    expect(choose(6, 6, 6, 6)).toBe('4d6');
    expect(choose(4, 6, 6, 8, 10, 12, 20)).toBe('8d6');
  });

  it('preserves the real sequence for a short roll and reserves its ending for a long one', () => {
    const hit = { time: 0.4, die: 0, x: 0, pan: -0.5, speed: 12, withDie: false };
    const rolling = { time: 0.98, speed: 2, pan: 0.2 };
    const motion = { hits: [hit], duration: 1.35, rolling: [rolling] };
    const short = passagesForThrow('1d20', 0.702, motion);
    expect(short).toHaveLength(1);
    expect(short[0]?.length).toBe(0.702);
    const [start, end] = passagesForThrow('1d20', 0.702, {
      ...motion,
      duration: 3,
      rolling: [{ ...rolling, time: 2.6 }],
    });
    if (!start || !end) throw new Error('Expected both recorded passages');
    expect(start.at + 0.03 / start.rate).toBeCloseTo(hit.time);
    expect(end.offset).toBeCloseTo(start.offset + start.length);
    expect(end.offset + end.length).toBeCloseTo(0.702);
    expect(end.at + end.length / end.rate).toBeCloseTo(2.72);
    expect(end.pan).toBe(rolling.pan);
    expect(passagesForThrow('1d20', 0.702, { hits: [], rolling: [], duration: 1 })).toEqual([]);
  });
});
