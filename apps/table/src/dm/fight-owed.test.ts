import { beforeEach, expect, it } from 'vitest';

import type { FightState, Fighter } from '../link.ts';
import { owed, turnPress } from './fight-owed.ts';
import { ui, type Attempt } from './fight-ui.ts';

const figure = (id: string, more: Partial<Fighter>): Fighter => ({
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
  kind: 'foe',
  source: id,
  ...more,
});

const fight: FightState = {
  encounter: 'road',
  round: 1,
  turn: 0,
  log: [],
  fighters: [
    figure('bran', { kind: 'hero', hp: null, maxHp: null }),
    figure('thug', { side: 'hostile' }),
  ],
};

const hit: Attempt = {
  attacker: 'bran',
  target: 'thug',
  attack: null,
  label: 'Атака',
  total: 17,
  natural: null,
  ac: 12,
  cover: 0,
  outcome: 'hit',
  mode: null,
  reasons: [],
  damage: 6,
  applied: false,
};

beforeEach(() => {
  ui.mode = { kind: 'idle' };
  ui.picked = null;
  ui.notice = null;
});

it('knows damage that would be lost with the turn', () => {
  expect(owed({ kind: 'idle' })).toBeNull();
  expect(owed({ kind: 'result', attempt: hit })).toBe(6);
  expect(owed({ kind: 'result', attempt: { ...hit, applied: true } })).toBeNull();
  expect(owed({ kind: 'result', attempt: { ...hit, damage: null } })).toBeNull();
  expect(owed({ kind: 'result', attempt: { ...hit, outcome: 'miss' } })).toBeNull();
  expect(owed({ kind: 'target', attacker: 'bran', attack: null, damage: 4 })).toBe(4);
  expect(owed({ kind: 'target', attacker: 'bran', attack: null })).toBeNull();
});

it('passes the turn when nothing waits', () => {
  const next = turnPress('fight-next', fight, ui);
  expect(next).not.toBe('ui');
  expect((next as FightState).turn).toBe(1);
});

it('asks instead of passing over damage, and keeps asking', () => {
  ui.mode = { kind: 'result', attempt: hit };
  expect(turnPress('fight-next', fight, ui)).toBe('ui');
  expect(ui.mode).toEqual({ kind: 'result', attempt: hit, asked: true });
  expect(turnPress('fight-next', fight, ui)).toBe('ui');
});

it('applies the damage and passes the turn in one step', () => {
  ui.mode = { kind: 'result', attempt: hit, asked: true };
  const next = turnPress('fight-next-apply', fight, ui) as FightState;
  expect(next.fighters[1]?.hp).toBe(4);
  expect(next.turn).toBe(1);
  expect(ui.mode).toEqual({ kind: 'idle' });
});

it('forgets the damage when the DM says so', () => {
  ui.mode = { kind: 'target', attacker: 'bran', attack: null, damage: 4, asked: true };
  const next = turnPress('fight-next-drop', fight, ui) as FightState;
  expect(next.fighters[1]?.hp).toBe(10);
  expect(next.turn).toBe(1);
  expect(turnPress('fight-pick', fight, ui)).toBeNull();
});
