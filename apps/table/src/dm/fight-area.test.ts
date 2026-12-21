import { describe, expect, it } from 'vitest';

import type { Fighter, FightState } from '../link.ts';
import { burst, toggled } from './fight-area.ts';
import type { Mode } from './fight-ui.ts';

const fighter = (id: string, more: Partial<Fighter> = {}): Fighter => ({
  id,
  name: id,
  side: 'hostile',
  img: null,
  x: 0,
  y: 0,
  init: 10,
  hp: 10,
  maxHp: 10,
  ac: 12,
  kind: 'foe',
  ...more,
});
const state: FightState = {
  encounter: 'dock-keepers',
  round: 1,
  turn: 0,
  fighters: [
    fighter('keeper'),
    fighter('helper', { concentrating: true }),
    fighter('bystander'),
    // A hero whose hit points the phone keeps: the book only says the hit.
    fighter('finn', { kind: 'hero', side: 'party', hp: 31, maxHp: 31, heard: 1 }),
  ],
  log: [],
};
const area: Extract<Mode, { kind: 'area' }> = { kind: 'area', step: 'who', value: '', hit: {} };

describe('damage to several figures at once', () => {
  it('marks a figure whole, then by half, then not at all', () => {
    const once = toggled(area, 'keeper');
    expect(once.hit).toEqual({ keeper: 'full' });
    const twice = toggled(once, 'keeper');
    expect(twice.hit).toEqual({ keeper: 'half' });
    expect(toggled(twice, 'keeper').hit).toEqual({});
    expect(toggled(once, 'helper').hit).toEqual({ keeper: 'full', helper: 'full' });
  });

  it('hurts each marked figure, a saved one by half rounded down, and nobody else', () => {
    const done = burst(state, 7, { keeper: 'full', helper: 'half', nobody: 'full' });
    const hp = (id: string) => done.state.fighters.find((f) => f.id === id)?.hp;
    expect(hp('keeper')).toBe(3);
    expect(hp('helper')).toBe(7);
    expect(hp('bystander')).toBe(10);
    // The one who concentrates is asked for a check.
    expect(done.checks).toEqual(['helper: концентрация, Телосложение Сл 10']);
  });

  it('says a hero’s hit for the table and leaves the hero’s hit points to the phone', () => {
    const done = burst(state, 9, { finn: 'full' });
    expect(done.state.fighters.find((f) => f.id === 'finn')?.hp).toBe(31);
    expect(done.state.log?.at(-1)).toMatchObject({ public: true, to: 'finn', amount: 9 });
  });

  it('does nothing with no damage', () => {
    expect(burst(state, 0, { keeper: 'full' }).state).toBe(state);
    expect(burst(state, 1, { keeper: 'half' }).state).toBe(state);
  });
});

it('credits both targets to a caster only when specified', () => {
  const targets = { keeper: 'full', helper: 'half' } as const;
  expect(
    burst(state, 9, targets, 'finn')
      .state.log?.filter((l) => l.by === 'finn')
      .map((l) => l.amount),
  ).toEqual([9, 4]);
  expect(burst(state, 9, targets).state.log?.some((l) => l.by)).toBe(false);
});
