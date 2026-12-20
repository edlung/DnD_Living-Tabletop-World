import { describe, expect, it } from 'vitest';

import { plannedLevels, withLevels } from './level-plan.ts';

describe('a book’s plan of levels', () => {
  it('rises twice in a book of eight evenings, to the fifth level at the final', () => {
    expect(plannedLevels(8, 3)).toEqual([3, 3, 3, 4, 4, 4, 5, 5]);
    expect(plannedLevels(6, 3)).toEqual([3, 3, 4, 4, 5, 5]);
  });

  it('rises three times in a long book', () => {
    expect(plannedLevels(12, 3)).toEqual([3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6]);
    expect(plannedLevels(10, 3)).toEqual([3, 3, 3, 4, 4, 5, 5, 5, 6, 6]);
  });

  it('never falls, begins at the book’s level, and a very short book rises as it can', () => {
    for (let evenings = 1; evenings <= 16; evenings += 1) {
      const plan = plannedLevels(evenings, 3);
      expect(plan[0]).toBe(3);
      expect(plan).toEqual([...plan].sort((a, b) => a - b));
      expect(plan.every((level, i) => i === 0 || level - (plan[i - 1] ?? level) <= 1)).toBe(true);
    }
    expect(plannedLevels(1, 3)).toEqual([3]);
    expect(plannedLevels(3, 3)).toEqual([3, 4, 5]);
    expect(plannedLevels(0, 3)).toEqual([]);
  });

  it('keeps a book’s own plan, and fills one that is not whole', () => {
    const own = [{ level: 3 }, { level: 3 }, { level: 4 }];
    expect(withLevels(own, 3)).toEqual(own);
    expect(withLevels([{ level: 5 }, {}, {}, {}], 3).map((c) => c.level)).toEqual([3, 3, 4, 5]);
    const untold: { title: string; level?: number }[] = [{ title: 'a' }, { title: 'b' }];
    expect(withLevels(untold, 2)).toEqual([
      { title: 'a', level: 2 },
      { title: 'b', level: 3 },
    ]);
  });
});
