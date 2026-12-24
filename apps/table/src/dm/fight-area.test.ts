import { describe, expect, it } from 'vitest';

import type { Fighter, FightState } from '../link.ts';
import { areaPress, areaSlip, burst, saveForThem, toggled } from './fight-area.ts';
import type { Mode, Ui } from './fight-ui.ts';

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

describe('the saves against a spell', () => {
  const area: Extract<Mode, { kind: 'area' }> = {
    kind: 'area',
    step: 'who',
    value: '20',
    hit: { keeper: 'full', helper: 'full', finn: 'full' },
    ask: { ability: 'dex', dc: 13, title: 'Огненный шар' },
    heard: {},
  };

  it('are thrown by the book for whoever has no phone, and decide the half', () => {
    const next = saveForThem(state, area, (f) => (f.id === 'keeper' ? 13 : 5));
    expect(next.hit).toEqual({ keeper: 'half', helper: 'full', finn: 'full' });
    expect(next.heard).toEqual({ keeper: 13, helper: 5 });
  });

  it('are not thrown twice, nor where nobody asks for one', () => {
    const once = saveForThem(state, area, () => 20);
    expect(saveForThem(state, once, () => 1)).toEqual(once);
    const plain = { ...area, ask: undefined } as unknown as typeof area;
    expect(saveForThem(state, plain, () => 1)).toBe(plain);
  });

  it('tells the table of everyone the burst caught', () => {
    expect(burst(state, 8, { keeper: 'full', finn: 'half' }).state.event).toBe(
      'Удар по области задел: keeper, finn',
    );
  });
});

describe('a burst nobody was caught by', () => {
  it('says so, and is written down for the table', () => {
    const asked: typeof area = {
      ...{ ...area, by: 'finn', value: '3', hit: { keeper: 'full' } },
      ask: { title: 'Священное пламя', ability: 'dex', dc: 13, negates: true },
    };
    // Until somebody threw there is nothing to say of it.
    expect(areaSlip(state, asked, false).text).not.toContain('Все спаслись');
    const saved = saveForThem(state, asked, () => 18);
    expect(areaSlip(state, saved, false).text).toContain('Все спаслись, урона нет.');
    const ui = { mode: saved, notice: null } as unknown as Ui;
    const next = areaPress('fight-area-none', {} as HTMLElement, state, ui);
    expect(next).toMatchObject({ event: 'finn, Священное пламя: все спаслись, урона нет' });
    expect(ui.mode.kind).toBe('idle');
  });
});
