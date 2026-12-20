import { describe, expect, it } from 'vitest';

import type { Campaign, Encounter, Hero } from '../data.ts';
import type { FightState } from '../link.ts';
import { damage, freshFight, heroStatus, leave, nextTurn } from './fight-state.ts';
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
