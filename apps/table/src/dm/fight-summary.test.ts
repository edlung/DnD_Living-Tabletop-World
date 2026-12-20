import { expect, it } from 'vitest';

import type { Campaign, Encounter } from '../data.ts';
import { damage, freshFight, heal, heroStatus, keepHeroHp } from './fight-state.ts';
import { fate, summary } from './fight-summary.ts';

const sheet = {
  classes: [{ classId: 'fighter', level: 3 }],
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  hitPoints: { max: 31, current: 31 },
  armorClass: 14,
  speedFt: 30,
  savingThrows: [],
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: [] },
  spellcasting: [],
};
const campaign = {
  heroes: [
    { key: 'bran', name: 'Бран', sheet, img: null, mini: null },
    { key: 'oma', name: 'Ома', sheet, img: null, mini: null },
  ],
} as unknown as Campaign;
const encounter = {
  key: 'cellar',
  battlefield: { width: 12, height: 8 },
  map: null,
  combatants: [
    { entity: 'bran', side: 'party', position: { x: 1, y: 1 } },
    { entity: 'oma', side: 'party', position: { x: 2, y: 1 } },
    { entity: 'thug', side: 'hostile', position: { x: 9, y: 6 } },
  ],
  foes: {
    thug: {
      key: 'thug',
      name: 'Разбойник',
      token: null,
      statBlock: {
        armorClass: 12,
        hitPoints: { max: 10 },
        speedFt: 30,
        abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        initiativeBonus: 0,
        attacksPerAction: 1,
        attacks: [],
      },
    },
  },
} as unknown as Encounter;

const status = (hp: number, at: number) => ({
  hero: 'bran',
  hp,
  max: 31,
  saves: { ok: 0, fail: 0 },
  at,
});
const line = (state: ReturnType<typeof freshFight>, id: string) => {
  const found = summary(state).lines.find((l) => l.id === id);
  if (!found) throw new Error(`no ${id}`);
  return found;
};

it('counts for a phone’s hero what the phone took, not what the DM said', () => {
  let state = heroStatus(freshFight(campaign, encounter), status(31, 1));
  // The DM says 16 and then 31; the player takes 15 of the first and ignores the second.
  state = damage(state, 'bran', 16, 'thug').state;
  state = heroStatus(state, status(16, 2));
  state = damage(state, 'bran', 31, 'thug').state;
  expect(line(state, 'bran')).toMatchObject({ taken: 15, declared: 47, fell: false, down: false });
  expect(line(state, 'thug').dealt).toBe(47);
  expect(summary(state).fallen).toEqual([]);
});

it('says nothing of «объявлено» when the phone took what was said', () => {
  let state = heroStatus(freshFight(campaign, encounter), status(31, 1));
  state = damage(state, 'bran', 5, 'thug').state;
  state = heroStatus(state, status(26, 2));
  expect(line(state, 'bran')).toMatchObject({ taken: 5, declared: 0 });
});

it('a hero who fell and stood up is not among the fallen', () => {
  let state = heroStatus(freshFight(campaign, encounter), status(4, 1));
  state = heroStatus(state, status(0, 2));
  expect(summary(state).fallen).toEqual(['Бран']);
  expect(fate(line(state, 'bran'), true)).toBe('без сознания');
  state = heroStatus(state, status(1, 3));
  expect(summary(state).fallen).toEqual([]);
  expect(line(state, 'bran')).toMatchObject({ fell: true, down: false, taken: 4 });
  expect(fate(line(state, 'bran'), true)).toBe('снова на ногах');
});

it('counts a hero the DM keeps and a foe by the numbers of the book', () => {
  let state = keepHeroHp(freshFight(campaign, encounter), 'oma', 31);
  state = damage(state, 'oma', 9, 'thug').state;
  state = damage(state, 'thug', 12, 'oma').state;
  expect(line(state, 'oma')).toMatchObject({ taken: 9, declared: 0, dealt: 12 });
  expect(fate(line(state, 'thug'), false)).toBe('пал');
  expect(summary(state).fallen).toEqual(['Разбойник']);
  // A phone that comes back with fewer hit points is a handover, not damage taken.
  state = heroStatus(state, { hero: 'oma', hp: 10, max: 31, saves: { ok: 0, fail: 0 }, at: 5 });
  expect(line(state, 'oma').taken).toBe(9);
  expect(line(heal(state, 'thug', 3), 'thug')).toMatchObject({ fell: true, down: false });
});
