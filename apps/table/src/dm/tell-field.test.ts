import { describe, expect, it } from 'vitest';

import type { Campaign, Encounter } from '../data.ts';
import type { Fighter, FightState } from '../link.ts';
import { moveHeard } from './tell-field.ts';

const fighter = (id: string, more: Partial<Fighter>): Fighter => ({
  id,
  name: id,
  side: 'party',
  img: null,
  x: 0,
  y: 0,
  init: 10,
  hp: 10,
  maxHp: 10,
  ac: 12,
  kind: 'hero',
  ...more,
});
const campaign = {
  id: 'c',
  heroes: [{ key: 'finn', sheet: { speedFt: 30 } }],
} as unknown as Campaign;
const encounter = {
  key: 'dock',
  foes: {},
  battlefield: { width: 14, height: 12 },
} as unknown as Encounter;
const state = (turn: number, more: Partial<Fighter> = {}): FightState => ({
  encounter: 'dock',
  round: 1,
  turn,
  fighters: [
    fighter('finn', { x: 1, y: 1, ...more }),
    fighter('keeper', { side: 'hostile', kind: 'foe', x: 5, y: 1 }),
  ],
});
const move = (x: number, y: number) =>
  ({ v: 1, campaign: 'c', hero: 'finn', fight: 'dock', x, y }) as const;

describe('a figure the player leads', () => {
  it('goes to a square within its speed, and the way is counted', () => {
    const next = moveHeard(campaign, encounter, state(0), move(4, 1));
    expect(next?.fighters[0]).toMatchObject({ x: 4, y: 1, walked: 15 });
  });

  it('stays when it is not the hero’s turn, too far, or another stands there', () => {
    expect(moveHeard(campaign, encounter, state(1), move(2, 1))).toBeNull();
    expect(moveHeard(campaign, encounter, state(0), move(9, 1))).toBeNull();
    expect(moveHeard(campaign, encounter, state(0), move(5, 1))).toBeNull();
    expect(moveHeard(campaign, encounter, state(0, { walked: 25 }), move(3, 1))).toBeNull();
  });

  it('stays when the hero is down', () => {
    expect(moveHeard(campaign, encounter, state(0, { hp: 0 }), move(2, 1))).toBeNull();
  });
});
