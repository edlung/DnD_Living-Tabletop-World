import { describe, expect, it } from 'vitest';

import type { Fighter, TvState } from '../link.ts';
import { forRemote, readScreenRoll, readScreenState } from './screen.ts';

const fighter = (over: Partial<Fighter>): Fighter => ({
  id: 'keeper',
  name: 'Смотритель',
  side: 'hostile',
  img: 'packs/lighthouse/img/keeper.webp',
  x: 3,
  y: 4,
  init: 12,
  hp: 7,
  maxHp: 10,
  ac: 13,
  kind: 'foe',
  conditions: [{ id: 'poisoned', rounds: 2 }],
  ...over,
});
const fight = (fighters: Fighter[]): TvState => ({
  campaign: 'lighthouse',
  seq: 9,
  call: null,
  view: {
    kind: 'fight',
    fight: {
      encounter: 'dock',
      round: 2,
      turn: 0,
      fighters,
      event: 'Финн попадает',
      log: [{ round: 1, text: 'Смотритель: −3 хитов (7/10)' }],
    },
  },
});

describe('what the book shows to a TV on another device', () => {
  it('reads who sits down before the first word, and nothing that is not a name', () => {
    const state = {
      campaign: 'lighthouse',
      seq: 3,
      call: null,
      view: { kind: 'seats', heroes: ['finn', 'tess', 7, ''], ready: ['finn', { a: 1 }] },
    };
    expect(readScreenState(state, 'lighthouse')?.view).toEqual({
      kind: 'seats',
      heroes: ['finn', 'tess'],
      ready: ['finn'],
    });
  });

  it('sends a fight without its numbers or its log: a figure is whole, hurt or down', () => {
    const sent = forRemote(
      fight([
        fighter({}),
        fighter({ id: 'b', hp: 5 }),
        fighter({ id: 'c', hp: 0 }),
        fighter({ id: 'finn', kind: 'hero', side: 'party', hp: null, maxHp: null, byDm: true }),
      ]),
    );
    const text = JSON.stringify(sent);
    expect(text).not.toContain('7/10');
    expect(text).not.toContain('"ac":13');
    expect(text).not.toContain('byDm');
    if (sent.view.kind !== 'fight') throw new Error('not a fight');
    expect(sent.view.fight.fighters.map((f) => [f.hp, f.maxHp, f.ac])).toEqual([
      [2, 2, null],
      [1, 2, null],
      [0, 2, null],
      [null, null, null],
    ]);
    expect(sent.view.fight.event).toBe('Финн попадает');
    // Any other view goes as it is.
    const cover: TvState = { campaign: 'lighthouse', seq: 1, call: null, view: { kind: 'cover' } };
    expect(forRemote(cover)).toBe(cover);
  });

  it('reads a state back whole, and what it sent is what it reads', () => {
    const sent = forRemote(fight([fighter({}), fighter({ id: 'c', hp: 0, conditions: [] })]));
    expect(readScreenState(JSON.parse(JSON.stringify(sent)), 'lighthouse')).toEqual(sent);
    const scene = { campaign: 'lighthouse', seq: 2, view: { kind: 'scene', place: 'harbor' } };
    expect(readScreenState(scene, 'lighthouse')).toEqual({ ...scene, call: null });
    const called = { ...scene, call: { title: 'Атлетика', detail: 'Финн', dc: 15 } };
    expect(readScreenState(called, 'lighthouse')?.call).toEqual({
      title: 'Атлетика',
      detail: 'Финн',
    });
  });

  it('carries a picture that was taken back, and a number said aloud, as they are', () => {
    const back = { campaign: 'lighthouse', seq: 3, view: { kind: 'cover' }, call: null };
    expect(readScreenState({ ...back, undone: true }, 'lighthouse')).toEqual({
      ...back,
      undone: true,
    });
    expect(readScreenState({ ...back, undone: 'yes' }, 'lighthouse')).toEqual(back);
    const die = { sides: 20, value: 13 };
    const said = { id: 'abc', label: 'Атлетика', formula: '1к20+2', dice: [die], modifier: 2 };
    const result = { ...said, total: 15, natural: null, mode: null };
    expect(readScreenRoll({ campaign: 'lighthouse', result, told: true }, 'lighthouse')?.told).toBe(
      true,
    );
    // A sum with no die behind it cannot be counted again: the far screen leaves it out.
    expect(
      readScreenRoll({ campaign: 'lighthouse', result: { ...result, dice: [] } }, 'lighthouse'),
    ).toBeNull();
  });

  it('refuses another book, an unknown view, a foreign picture and numbers out of range', () => {
    const base = { campaign: 'lighthouse', seq: 1, call: null };
    expect(readScreenState({ ...base, view: { kind: 'cover' } }, 'other')).toBeNull();
    expect(readScreenState({ ...base, view: { kind: 'secrets' } }, 'lighthouse')).toBeNull();
    expect(readScreenState({ ...base, view: { kind: 'scene' } }, 'lighthouse')).toBeNull();
    expect(readScreenState({ ...base, seq: -1, view: { kind: 'cover' } }, 'lighthouse')).toBeNull();
    const withPicture = (img: string) =>
      readScreenState(forRemote(fight([fighter({ img })])), 'lighthouse');
    const imgOf = (state: TvState | null) =>
      state?.view.kind === 'fight' ? state.view.fight.fighters[0]?.img : 'none';
    expect(imgOf(withPicture('packs/lighthouse/img/keeper.webp'))).toBe(
      'packs/lighthouse/img/keeper.webp',
    );
    for (const bad of [
      'https://elsewhere.example/x.png',
      'javascript:alert(1)',
      'packs/../secret',
      'blob:https://site/1',
    ])
      expect(imgOf(withPicture(bad))).toBeNull();
    const numbers = fight([fighter({})]);
    if (numbers.view.kind !== 'fight') throw new Error('not a fight');
    // Hit points as numbers are not a far screen's to read.
    expect(readScreenState(numbers, 'lighthouse')).toBeNull();
  });

  it('counts a roll’s total itself', () => {
    const roll = {
      campaign: 'lighthouse',
      who: 'Финн · проверка',
      title: 'Атлетика',
      result: {
        id: 'abc',
        label: 'Атлетика',
        formula: '1к20+5',
        dice: [{ sides: 20, value: 12 }],
        modifier: 5,
        total: 99,
        natural: null,
        mode: null,
      },
    };
    const read = readScreenRoll(roll, 'lighthouse');
    expect(read?.result.total).toBe(17);
    expect(read?.who).toBe('Финн · проверка');
    // The DM's own roll has no name.
    expect(readScreenRoll({ campaign: 'lighthouse', result: roll.result }, 'lighthouse')).toEqual({
      campaign: 'lighthouse',
      result: read?.result,
    });
    expect(readScreenRoll(roll, 'other')).toBeNull();
    expect(
      readScreenRoll({ ...roll, result: { ...roll.result, dice: [] } }, 'lighthouse'),
    ).toBeNull();
  });
});
