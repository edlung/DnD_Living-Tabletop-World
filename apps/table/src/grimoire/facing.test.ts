import { describe, expect, it } from 'vitest';

import { gazes, paintedTo, turnedOver } from './facing.ts';

const at = (id: string, side: 'party' | 'hostile' | 'neutral', x: number, y: number) => ({
  ...{ id, side, x, y },
});

describe('who looks where', () => {
  it('is at the opponent, wherever the two stand', () => {
    const to = gazes([at('hero', 'party', 1, 2), at('foe', 'hostile', 8, 3)], 10);
    expect([to.get('hero'), to.get('foe')]).toEqual([1, -1]);
    const past = gazes([at('hero', 'party', 9, 2), at('foe', 'hostile', 4, 3)], 10);
    expect([past.get('hero'), past.get('foe')]).toEqual([-1, 1]);
  });

  it('is at the nearest of them, not at the crowd behind', () => {
    const to = gazes(
      [
        at('hero', 'party', 5, 5),
        at('near', 'hostile', 4, 5),
        ...[1, 2, 3, 4].map((y) => at(`far-${String(y)}`, 'hostile', 9, y)),
      ],
      10,
    );
    expect(to.get('hero')).toBe(-1);
  });

  it('is at one another for those who act on each other now, friends too', () => {
    const all = [
      at('healer', 'party', 2, 2),
      at('hurt', 'party', 1, 2),
      at('foe', 'hostile', 8, 2),
    ];
    expect(gazes(all, 10).get('healer')).toBe(1);
    const now = gazes(all, 10, ['healer', 'hurt']);
    expect([now.get('healer'), now.get('hurt')]).toEqual([-1, 1]);
  });

  it('is at the middle of the board when there is nobody to look at', () => {
    const to = gazes([at('left', 'party', 0, 0), at('right', 'party', 9, 0)], 10);
    expect([to.get('left'), to.get('right')]).toEqual([1, -1]);
    // One right behind the other: neither side is better, the middle decides.
    const column = gazes([at('hero', 'party', 1, 1), at('foe', 'hostile', 1, 2)], 10);
    expect([column.get('hero'), column.get('foe')]).toEqual([1, 1]);
  });
});

describe('how a figure is painted', () => {
  it('is to the right unless it is known otherwise, and a portrait has no side', () => {
    expect(paintedTo('packs/nowhere/img/mini-ada.webp')).toBe(1);
    expect(paintedTo('https://x.y/packs/nowhere/img/foe-gate-foe-2.t.webp?1')).toBe(1);
    expect(paintedTo('packs/nowhere/img/ada.webp')).toBe(0);
    expect(paintedTo(null)).toBe(0);
    expect(turnedOver('packs/nowhere/img/mini-ada.webp', -1)).toBe(true);
    expect(turnedOver('packs/nowhere/img/mini-ada.webp', 1)).toBe(false);
    expect(turnedOver('packs/nowhere/img/ada.webp', -1)).toBe(false);
  });
});
