import { describe, expect, it } from 'vitest';

import { Pace } from './pace.ts';

const run = (pace: Pace, seconds: number, frames: number) => {
  for (let i = 0; i < frames; i += 1) pace.took(seconds);
};

describe('the pace of a slow device', () => {
  it('shows everything while the frames come in time', () => {
    const pace = new Pace();
    run(pace, 1 / 30, 500);
    expect([pace.level, pace.most, pace.rich]).toEqual([0, 1920, true]);
  });

  it('shows less step by step when they do not, and stops at the least', () => {
    const pace = new Pace();
    run(pace, 1 / 20, 50);
    expect([pace.level, pace.rich]).toEqual([1, true]);
    run(pace, 1 / 20, 50);
    expect([pace.level, pace.rich]).toEqual([2, false]);
    run(pace, 1 / 20, 5000);
    expect([pace.level, pace.most]).toEqual([3, 960]);
  });

  it('lets a device without a graphics card off in two seconds, not after fifty frames', () => {
    const pace = new Pace();
    run(pace, 0.3, 8);
    expect([pace.level, pace.rich]).toEqual([2, false]);
    const crawling = new Pace();
    run(crawling, 0.9, 7);
    expect(crawling.rich).toBe(false);
    const stuck = new Pace();
    run(stuck, 3, 7);
    expect(stuck.rich).toBe(false);
    const known = new Pace();
    known.least();
    expect([known.level, known.most]).toEqual([3, 960]);
  });

  it('does not take a page that was away for a slow device', () => {
    const pace = new Pace();
    for (let i = 0; i < 50; i += 1) {
      run(pace, i % 2 ? 1.2 : 3600, 1);
      run(pace, 1 / 60, 20);
    }
    expect(pace.level).toBe(0);
  });
});
