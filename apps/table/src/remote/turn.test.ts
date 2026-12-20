import { describe, expect, it } from 'vitest';

import type { Fighter, FightState } from '../link.ts';
import { readTell } from './tell.ts';
import { NO_TURN, readTurn, turnOf, wordFor } from './turn.ts';

const fighter = (
  id: string,
  kind: NonNullable<Fighter['kind']>,
  more: Partial<Fighter> = {},
): Fighter => ({
  id,
  name: id,
  side: kind === 'hero' ? 'party' : 'hostile',
  img: null,
  x: 0,
  y: 0,
  init: 10,
  hp: 10,
  maxHp: 10,
  ac: 12,
  kind,
  ...more,
});
const state = (turn: number, fighters: Fighter[]): FightState => ({
  encounter: 'dock-keepers',
  round: 2,
  turn,
  fighters,
});
const heroes = ['finn', 'tess'];
const table = [
  fighter('finn', 'hero', { name: 'Финн Меднолист' }),
  fighter('keeper', 'foe', { name: 'Смотритель причала' }),
  fighter('tess#2', 'hero', { name: 'Тэс', source: 'tess' }),
  fighter('helper', 'foe', { name: 'Помощник смотрителя', hp: 0 }),
];
const out = (fighters: Fighter[]) => (index: number) => (fighters[index]?.hp ?? 1) <= 0;

describe('whose turn it is, from the book to the cards', () => {
  it('names the acting figure, the hero whose turn it is and the hero right after', () => {
    expect(turnOf(state(0, table), heroes, out(table))).toEqual({
      on: true,
      round: 2,
      at: 'finn',
      name: 'Финн Меднолист',
      next: null,
    });
    // A foe acts; the next figure is a hero, by its key in the book.
    expect(turnOf(state(1, table), heroes, out(table))).toEqual({
      on: true,
      round: 2,
      at: null,
      name: 'Смотритель причала',
      next: 'tess',
    });
    // A figure out of the fight is passed over: after Tess comes Finn, not the fallen helper.
    expect(turnOf(state(2, table), heroes, out(table)).next).toBe('finn');
    expect(turnOf(state(9, table), heroes, out(table))).toEqual(NO_TURN);
  });

  it('carries no number of the fight', () => {
    const sent = JSON.stringify(turnOf(state(1, table), heroes, out(table)));
    expect(sent).not.toMatch(/hp|ac|init/);
  });

  it('is read anew on a card, and says its word to that card’s hero', () => {
    const turn = readTurn({ on: true, round: 3, at: 'finn', name: 'Финн', next: 'tess', hp: 4 });
    expect(turn).toEqual({ on: true, round: 3, at: 'finn', name: 'Финн', next: 'tess' });
    if (!turn) throw new Error('unread');
    expect(wordFor(turn, 'finn')).toBe('yours');
    expect(wordFor(turn, 'tess')).toBe('next');
    expect(wordFor(turn, 'asya')).toBe('other');
    expect(wordFor(NO_TURN, 'finn')).toBe('none');
    expect(readTurn({ on: false })).toEqual(NO_TURN);
    expect(readTurn({ on: true, round: 0, name: 'x' })).toBeNull();
    expect(readTurn({ on: true, round: 1.5, name: 'x' })).toBeNull();
    expect(readTurn({ on: true, round: 1, name: 'я'.repeat(61) })).toBeNull();
    expect(readTurn({ on: true, round: 1, name: 'x', at: 7 })?.at).toBeNull();
    expect(readTurn({ round: 1, name: 'x' })).toBeNull();
  });

  it('reaches a card only as its own book’s word, for its hero or for all', () => {
    const tell = { v: 1, campaign: 'lighthouse', kind: 'turn', to: null, body: { on: false } };
    expect(readTell(tell, 'lighthouse', 'finn')).toEqual({ kind: 'turn', body: { on: false } });
    expect(readTell({ ...tell, to: 'finn' }, 'lighthouse', 'finn')?.kind).toBe('turn');
    expect(readTell({ ...tell, to: 'tess' }, 'lighthouse', 'finn')).toBeNull();
    expect(readTell(tell, 'other', 'finn')).toBeNull();
    expect(readTell({ ...tell, body: [] }, 'lighthouse', 'finn')).toBeNull();
    expect(readTell({ ...tell, v: 2 }, 'lighthouse', 'finn')).toBeNull();
    expect(readTell('turn', 'lighthouse', 'finn')).toBeNull();
  });
});
