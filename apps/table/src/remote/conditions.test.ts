import { describe, expect, it } from 'vitest';

import { marked, rollMode, exhaustionOf } from '../player/ailments.ts';
import type { Kept } from '../player/hero-state.ts';
import { readRemoteConditions } from './conditions.ts';

describe('the DM’s conditions on a card (offline Stage 1400)', () => {
  const message = {
    v: 1,
    campaign: 'lighthouse',
    heroes: [
      {
        hero: 'finn',
        conditions: [
          { id: 'poisoned', rounds: 2 },
          { id: 'made-up', rounds: 1 },
          { id: 'prone', rounds: -3 },
          { id: 'exhaustion', rounds: null },
        ],
        concentrating: true,
      },
    ],
  };

  it('takes its own hero, known conditions and whole rounds only', () => {
    expect(readRemoteConditions(message, 'lighthouse', 'finn')).toEqual({
      conditions: [
        { id: 'poisoned', rounds: 2 },
        { id: 'exhaustion', rounds: null },
      ],
      concentrating: true,
    });
    expect(readRemoteConditions(message, 'other-book', 'finn')).toBeNull();
    expect(readRemoteConditions(message, 'lighthouse', 'mika')).toEqual({
      conditions: [],
      concentrating: false,
    });
    expect(readRemoteConditions({ v: 2 }, 'lighthouse', 'finn')).toBeNull();
  });

  it('counts with the player’s marks, once each; Exhaustion is at least one', () => {
    const kept: Kept = {
      hp: 10,
      slots: [],
      conditions: ['poisoned', 'invisible'],
      fromDm: {
        conditions: [
          { id: 'poisoned', rounds: 2 },
          { id: 'exhaustion', rounds: null },
        ],
        concentrating: false,
      },
    };
    expect(marked(kept)).toEqual(['poisoned', 'invisible']);
    expect(exhaustionOf(kept)).toBe(1);
    expect(rollMode(kept, 'attack', null).mode).toBeNull();
  });
});
