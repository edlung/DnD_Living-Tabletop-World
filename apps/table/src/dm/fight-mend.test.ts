import { describe, expect, it } from 'vitest';

import type { Campaign, Encounter, Hero } from '../data.ts';
import type { FightState } from '../link.ts';
import { tagDeclarations, settleReceipts } from './fight-receipts.ts';
import {
  moveFighter,
  keepHeroHp,
  setTemp,
  damage,
  freshFight,
  heroStatus,
  leave,
  nextTurn,
} from './fight-state.ts';
import { heroJoins, setInitiative, stepBack, whatWas } from './fight-mend.ts';

const sheet = {
  classes: [{ classId: 'fighter', level: 3 }],
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  hitPoints: { max: 20, current: 20 },
  armorClass: 14,
  speedFt: 30,
  savingThrows: [],
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: [] },
  spellcasting: [],
};
const campaign = {
  heroes: [
    { key: 'asya', name: 'Ася', sheet, img: null, mini: null },
    { key: 'finn', name: 'Финн', sheet, img: null, mini: null },
  ],
} as unknown as Campaign;
const encounter = {
  key: 'dock',
  battlefield: { width: 12, height: 8 },
  map: null,
  combatants: [
    { entity: 'asya', side: 'party', position: { x: 1, y: 1 } },
    { entity: 'finn', side: 'party', position: { x: 2, y: 1 } },
    { entity: 'keeper', side: 'hostile', position: { x: 9, y: 6 } },
  ],
  foes: {
    keeper: {
      key: 'keeper',
      name: 'Смотритель',
      token: null,
      statBlock: {
        armorClass: 12,
        hitPoints: { max: 10 },
        speedFt: 30,
        abilities: sheet.abilities,
        initiativeBonus: 0,
        attacksPerAction: 1,
        attacks: [],
      },
    },
  },
} as unknown as Encounter;

/** The fight with initiatives 15, 10, 5 in the book's order. */
function fight(): FightState {
  const fresh = freshFight(campaign, encounter);
  return { ...fresh, fighters: fresh.fighters.map((f, i) => ({ ...f, init: 15 - i * 5 })) };
}
const order = (state: FightState) => state.fighters.map((f) => f.id);

describe('mending a fight', () => {
  it('puts a typed initiative in the order and leaves the turn with its figure', () => {
    let state = nextTurn(fight());
    expect(state.fighters[state.turn]?.id).toBe('finn');
    state = setInitiative(state, 'keeper', 22);
    expect(order(state)).toEqual(['keeper', 'asya', 'finn']);
    expect(state.fighters[state.turn]?.id).toBe('finn');
    expect(state.log?.at(-1)?.text).toBe('Смотритель: инициатива 22');
    // A tie keeps the order the figures already had; the same number changes nothing.
    state = setInitiative(state, 'finn', 15);
    expect(order(state)).toEqual(['keeper', 'asya', 'finn']);
    expect(setInitiative(state, 'finn', 15)).toBe(state);
    expect(setInitiative(state, 'nobody', 3)).toBe(state);
  });

  it('steps back to the state before, keeping what the phones said since', () => {
    const before = fight();
    let now = damage(before, 'keeper', 4).state;
    now = heroStatus(now, { hero: 'finn', hp: 7, max: 20, saves: { ok: 0, fail: 0 }, at: 50 });
    const back = stepBack(before, now);
    expect(back.fighters.find((f) => f.id === 'keeper')?.hp).toBe(10);
    expect(back.fighters.find((f) => f.id === 'finn')).toMatchObject({ hp: 7, heard: 50 });
    expect(back.log ?? []).toHaveLength(0);
    expect(whatWas(before, damage(before, 'keeper', 4).state)).toBe('Смотритель: −4 хита (6/10)');
  });

  it('says a turn passed when that is what is undone', () => {
    const before = fight();
    expect(whatWas(before, nextTurn(before))).toBe('переход хода (ходил бы: Финн)');
    expect(whatWas(before, before)).toBeNull();
  });

  it('lets a hero taken out join again, once, in its place in the order', () => {
    const finn = campaign.heroes[1] as Hero;
    const without = leave(fight(), 'finn');
    expect(order(without)).toEqual(['asya', 'keeper']);
    const back = heroJoins(without, finn, { x: 5, y: 5 }, 12);
    expect(order(back)).toEqual(['asya', 'finn', 'keeper']);
    expect(back.fighters[1]).toMatchObject({ kind: 'hero', side: 'party', hp: null, ac: 14 });
    expect(back.event).toBe('Финн возвращается в бой (инициатива 12)');
    expect(heroJoins(back, finn, { x: 6, y: 5 }, 20)).toBe(back);
  });
});

it('does not revive a manually injured hero or silently replace temporary HP on late entry', () => {
  const late = { hero: 'finn', hp: 20, max: 20, saves: { ok: 0, fail: 0 }, at: 123 };
  const manual = keepHeroHp(fight(), 'finn', 20);
  for (const hp of [0, 11]) {
    const before = damage(manual, 'finn', 20 - hp).state;
    const after = heroStatus(before, late);
    expect(after.fighters[1]).toMatchObject({ hp, byDm: true });
    expect(after.event).toBe(before.event);
  }
  expect(heroStatus(setTemp(manual, 'finn', 5), late).fighters[1]).toMatchObject({
    temp: 5,
    byDm: true,
  });
  expect(heroStatus(manual, late).fighters[1]?.byDm).toBe(false);
});

it('withdraws only the pending damage from the last step, leaving earlier offers and accepted damage', () => {
  const start = heroStatus(fight(), {
    hero: 'finn',
    hp: 20,
    max: 20,
    saves: { ok: 0, fail: 0 },
    at: 1,
  });
  const before = tagDeclarations(start, damage(start, 'finn', 3).state);
  const hit = tagDeclarations(before, damage(before, 'finn', 4).state);
  const id = hit.log?.at(-1)?.hurtId ?? '';
  expect(id).toBeTruthy();
  expect(stepBack(before, hit).log).toEqual(before.log);
  const settled = settleReceipts(hit, 'finn', [{ id, lost: 4 }], false);
  expect(stepBack(before, settled).log?.at(-1)?.accepted).toBe(4);
});

it('charges multiple moves in one turn, honors terrain and restores the previous distance on undo', () => {
  const first = fight(),
    f = first.fighters[0];
  if (!f) throw Error('no fighter');
  const a = moveFighter(first, [20, 20], f.id, 3, 0, 15);
  const b = moveFighter(a, [20, 20], f.id, 6, 0, 15);
  expect(b.fighters[0]?.walked).toBe(30);
  expect(stepBack(a, b).fighters[0]?.walked).toBe(15);
  expect(nextTurn(b).fighters[0]?.walked ?? 0).toBe(0);
});

it('counts a late phone acceptance after undo once and asks for reconciliation privately', () => {
  const start = heroStatus(fight(), {
    hero: 'finn',
    hp: 20,
    max: 20,
    saves: { ok: 0, fail: 0 },
    at: 1,
  });
  const hit = tagDeclarations(start, damage(start, 'finn', 5).state);
  const receipts = [{ id: hit.log?.at(-1)?.hurtId ?? '', lost: 4 }];
  const undone = stepBack(start, hit);
  const confirmed = settleReceipts(undone, 'finn', receipts, true);
  expect(confirmed.fighters[1]?.hp).toBe(16);
  expect(confirmed.log?.at(-1)).toMatchObject({ to: 'finn', accepted: 4 });
  expect(confirmed.log?.at(-1)?.text).toContain('Согласуйте');
  expect(confirmed.event).toBe(undone.event);
  expect(settleReceipts(confirmed, 'finn', receipts, true)).toBe(confirmed);
  expect(settleReceipts(undone, 'asya', receipts, true)).toBe(undone);
});
