import { expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import type { FightState, Fighter } from '../link.ts';
import { downNote, riseAfter } from './fight-gentle.ts';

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
  kind: 'hero',
  source: id,
  ...more,
});

const fight: FightState = {
  encounter: 'cellar',
  round: 3,
  turn: 0,
  log: [],
  fighters: [
    figure('Бран', { hp: 0, byDm: true }),
    figure('Мира', { hp: 0, heard: 1 }),
    figure('Тэс', { hp: 4, byDm: true }),
    figure('Разбойник', { kind: 'foe', side: 'hostile', hp: 0 }),
  ],
};
const gentle = { id: 'wheel', noDeathSaves: true } as unknown as Campaign;
const usual = { id: 'book' } as unknown as Campaign;

it('a usual book leaves the fallen as they are', () => {
  expect(riseAfter(usual, fight)).toBe(fight);
  expect(downNote(usual, fight)).toBe('');
});

it('the heroes the book keeps rise with 1 hit point when the fight ends', () => {
  const after = riseAfter(gentle, fight);
  const hp = Object.fromEntries(after.fighters.map((f) => [f.id, f.hp]));
  // The phone owns its hero's hit points (ADR 0088); a foe stays down.
  expect(hp).toEqual({ Бран: 1, Мира: 0, Тэс: 4, Разбойник: 0 });
});

it('the summary reminds of the heroes whose phones still say 0', () => {
  const note = downNote(gentle, riseAfter(gentle, fight));
  expect(note === '' ? '' : note.text).toContain('Мира: после боя приходит в себя с 1 хитом');
  const up = { ...fight, fighters: fight.fighters.map((f) => ({ ...f, hp: 5 })) };
  expect(downNote(gentle, up)).toBe('');
});
