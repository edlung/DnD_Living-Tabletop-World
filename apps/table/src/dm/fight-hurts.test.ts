import { expect, it } from 'vitest';

import type { FightState, Fighter } from '../link.ts';
import { damage } from './fight-state.ts';
import { hurtsOf } from './fight-hurts.ts';
import { tagDeclarations, settleReceipts } from './fight-receipts.ts';
import { summary } from './fight-summary.ts';
import { stepBack } from './fight-mend.ts';

const figure = (id: string, more: Partial<Fighter>): Fighter => ({
  id,
  name: id,
  side: 'party',
  img: null,
  x: 0,
  y: 0,
  init: 10,
  hp: null,
  maxHp: null,
  ac: 12,
  kind: 'hero',
  source: id,
  ...more,
});

const fight: FightState = {
  encounter: 'road',
  round: 1,
  turn: 0,
  log: [],
  fighters: [
    figure('bran', { name: 'Бран', hp: 20, maxHp: 20, heard: 1 }),
    figure('mira', { name: 'Мира', hp: 14, maxHp: 14, byDm: true }),
    figure('thug', { name: 'Разбойник 2', kind: 'foe', side: 'hostile', hp: 11, maxHp: 11 }),
  ],
};

it('finds the damage dealt a hero whose phone keeps the hit points, with who dealt it', () => {
  const after = damage(fight, 'bran', 16, 'thug').state;
  expect(hurtsOf(fight, after)).toEqual([{ hero: 'bran', amount: 16, by: 'Разбойник 2' }]);
  // The book's copy waits for the phone: the hero's hit points here did not move.
  expect(after.fighters[0]?.hp).toBe(20);
});

it('says nothing for a hero the DM keeps, for a foe, or for a step taken back', () => {
  const kept = damage(fight, 'mira', 5, 'thug').state;
  expect(hurtsOf(fight, kept)).toEqual([]);
  const foe = damage(fight, 'thug', 5, 'bran').state;
  expect(hurtsOf(fight, foe)).toEqual([]);
  const after = damage(fight, 'bran', 16).state;
  expect(hurtsOf(after, fight)).toEqual([]);
  expect(hurtsOf(after, after)).toEqual([]);
});

it('counts each new hit once when two land in one change', () => {
  const once = damage(fight, 'bran', 3).state;
  const twice = damage(once, 'bran', 4, 'thug').state;
  expect(hurtsOf(fight, twice)).toEqual([
    { hero: 'bran', amount: 3 },
    { hero: 'bran', amount: 4, by: 'Разбойник 2' },
  ]);
  expect(hurtsOf(once, twice)).toEqual([{ hero: 'bran', amount: 4, by: 'Разбойник 2' }]);
});

it('settles an adjusted or absorbed hit only for its original hero and fight', () => {
  const original = tagDeclarations(fight, damage(fight, 'bran', 7).state);
  const next = tagDeclarations(original, damage(original, 'bran', 7).state);
  const first = original.log?.at(-1)?.hurtId ?? '';
  const second = next.log?.at(-1)?.hurtId ?? '';
  expect(first).toMatch(/^[a-z0-9]{6,16}$/);
  expect(second).not.toBe(first);
  const receipts = [
    { id: first, lost: 3 },
    { id: second, lost: 0 },
  ];
  expect(settleReceipts(next, 'mira', receipts, true)).toBe(next);
  expect(settleReceipts(fight, 'bran', receipts, true)).toBe(fight);
  const settled = settleReceipts(next, 'bran', receipts, true);
  expect(summary(settled).lines.find((l) => l.id === 'bran')).toMatchObject({
    taken: 3,
    declared: 14,
  });
  expect(settled.fighters[0]?.hp).toBe(17);
  expect(settleReceipts(settled, 'bran', receipts, true)).toBe(settled);
  expect(hurtsOf(next, settled)).toEqual([]);
  const back = stepBack(original, settled);
  expect(summary(back).lines.find((l) => l.id === 'bran')?.taken).toBe(3);
  expect(hurtsOf(settled, back)).toEqual([]);
});
