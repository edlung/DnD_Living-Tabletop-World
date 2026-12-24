import { describe, expect, it } from 'vitest';

import type { Campaign, Encounter } from '../data.ts';
import type { FightState, Fighter } from '../link.ts';
import {
  addCondition,
  damage,
  delay,
  freshFight,
  heal,
  heroStatus,
  join,
  keepHeroHp,
  keptHere,
  leave,
  phoneSilent,
  removeCondition,
  setConcentration,
  setTemp,
  upgradeSaved,
  gridOf,
  moveFighter,
  nextTurn,
  rollInitiative,
  withCurrentArt,
} from './fight-state.ts';
import { summary } from './fight-summary.ts';

const sheet = (dex: number) => ({
  classes: [{ classId: 'fighter', level: 3 }],
  abilities: { str: 10, dex, con: 10, int: 10, wis: 10, cha: 10 },
  hitPoints: { max: 20, current: 20 },
  armorClass: 14,
  speedFt: 30,
  savingThrows: [],
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: [] },
  spellcasting: [],
});
const statBlock = (hp: number, initiativeBonus: number) => ({
  armorClass: 12,
  hitPoints: { max: hp },
  speedFt: 30,
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  initiativeBonus,
  attacksPerAction: 1,
  attacks: [],
});

const campaign = {
  heroes: [
    { key: 'asya', name: 'Ася', sheet: sheet(14), img: null, mini: null },
    { key: 'finn', name: 'Финн', sheet: sheet(10), img: null, mini: null },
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
  foes: { keeper: { key: 'keeper', name: 'Смотритель', statBlock: statBlock(10, 2), token: null } },
} as unknown as Encounter;

/** Words that roll the given d20 faces in turn. */
const faces = (...list: number[]) => {
  let i = 0;
  return () => (list[i++] ?? 1) - 1;
};

describe('a fight at the table', () => {
  it('starts with foes at full hit points and heroes’ hit points left to their players', () => {
    const state = freshFight(campaign, encounter);
    expect(state.fighters.map((f) => [f.id, f.hp])).toEqual([
      ['asya', null],
      ['finn', null],
      ['keeper', 10],
    ]);
    expect(gridOf(encounter)).toEqual([12, 8]);
  });

  it('shows a saved fight with the pictures the book has now, keeping the rest', () => {
    const saved = freshFight(campaign, encounter);
    const stale = {
      ...saved,
      fighters: saved.fighters.map((f) =>
        f.id === 'keeper' ? { ...f, img: 'img/old.webp', hp: 6 } : f,
      ),
    };
    const fresh = freshFight(campaign, encounter).fighters.find((f) => f.id === 'keeper');
    const now = withCurrentArt(campaign, encounter, stale).fighters.find((f) => f.id === 'keeper');
    expect(now?.img).toBe(fresh?.img);
    expect(now?.hp).toBe(6);
  });

  it('orders by initiative; a tie goes to the higher bonus, then to the heroes', () => {
    // Both Champions keep the higher die. The keeper rolls one die. Each roll also draws an id.
    const state = rollInitiative(campaign, encounter, faces(2, 10, 1, 12, 3, 1, 10, 1));
    expect(state.fighters.map((f) => [f.id, f.init])).toEqual([
      ['asya', 12],
      ['keeper', 12],
      ['finn', 12],
    ]);
  });

  it('passes over a fallen foe and counts rounds', () => {
    let state = freshFight(campaign, encounter);
    state = damage(state, 'keeper', 99).state;
    expect(state.fighters[2]?.hp).toBe(0);
    state = nextTurn(state);
    expect([state.turn, state.round]).toEqual([1, 1]);
    state = nextTurn(state);
    expect([state.turn, state.round]).toEqual([0, 2]);
  });

  it('keeps a foe between 0 and full', () => {
    let state = freshFight(campaign, encounter);
    state = damage(state, 'keeper', 4).state;
    state = heal(state, 'keeper', 10);
    expect(state.fighters[2]?.hp).toBe(10);
  });

  it('keeps a moved figure on the grid', () => {
    const state = moveFighter(freshFight(campaign, encounter), [12, 8], 'finn', 40, -3);
    expect(state.fighters[1]).toMatchObject({ x: 11, y: 0 });
  });

  it('takes damage from temporary hit points first and tells of a fall', () => {
    let state = setTemp(freshFight(campaign, encounter), 'keeper', 3);
    const hit = damage(state, 'keeper', 5, 'asya');
    expect(hit.state.fighters[2]).toMatchObject({ hp: 8, temp: 0 });
    state = damage(hit.state, 'keeper', 20, 'finn').state;
    expect(state.fighters[2]?.hp).toBe(0);
    expect(state.event).toBe('Смотритель падает');
    expect(heal(state, 'keeper', 4).fighters[2]?.hp).toBe(4);
    const result = summary(state);
    expect(result.fallen).toEqual(['Смотритель']);
    expect(result.lines.find((l) => l.id === 'asya')?.dealt).toBe(5);
    expect(result.lines.find((l) => l.id === 'keeper')?.taken).toBe(25);
  });

  it('tells a hit on a hero to the table and leaves the hit points to the phone', () => {
    const state = damage(freshFight(campaign, encounter), 'finn', 6, 'keeper').state;
    expect(state.fighters[1]?.hp).toBeNull();
    expect(state.event).toBe('Смотритель → Финн: 6 урона');
  });

  it('asks for a concentration check after damage, ends it when incapacitated', () => {
    let state = setConcentration(freshFight(campaign, encounter), 'keeper', true);
    expect(damage(state, 'keeper', 4).concentration).toBe(10);
    state = addCondition(state, 'keeper', 'stunned', 1);
    expect(state.fighters[2]?.concentrating).toBe(false);
  });

  it('counts a condition’s rounds at the end of its creature’s turn', () => {
    let state = freshFight(campaign, encounter);
    state = addCondition(state, 'asya', 'poisoned', 1);
    state = addCondition(state, 'asya', 'prone', null);
    state = nextTurn(state);
    expect(state.fighters[0]?.conditions).toEqual([{ id: 'prone', rounds: null }]);
    expect(state.event).toBe('Ася: «Отравлен» прошло');
    expect(removeCondition(state, 'asya', 'prone').fighters[0]?.conditions).toEqual([]);
  });

  it('lets creatures join by initiative and leave, keeping the turn', () => {
    let state = { ...freshFight(campaign, encounter), turn: 1 };
    state = {
      ...state,
      fighters: state.fighters.map((f, i) => ({ ...f, init: [15, 10, 5][i] ?? 0 })),
    };
    const foe = encounter.foes['keeper'];
    if (!foe) throw new Error('no foe');
    state = join(state, { kind: 'foe', foe }, { x: 5, y: 5 }, 12);
    expect(state.fighters.map((f) => f.id)).toEqual(['asya', 'keeper#2', 'finn', 'keeper']);
    expect(state.fighters[1]?.name).toBe('Смотритель 2');
    expect(state.fighters[state.turn]?.id).toBe('finn');
    state = leave(state, 'asya');
    expect(state.fighters[state.turn]?.id).toBe('finn');
  });

  it('delays a turn behind the next creature', () => {
    const state = delay(freshFight(campaign, encounter));
    expect(state.fighters.map((f) => f.id)).toEqual(['finn', 'asya', 'keeper']);
    expect(state.turn).toBe(0);
  });

  it('takes a hero’s hit points and death saves from the phone', () => {
    let state = heroStatus(freshFight(campaign, encounter), {
      hero: 'finn',
      hp: 7,
      max: 20,
      saves: { ok: 0, fail: 0 },
      at: 1,
    });
    expect(state.fighters[1]).toMatchObject({ hp: 7, maxHp: 20 });
    state = heroStatus(state, { hero: 'finn', hp: 0, max: 20, saves: { ok: 0, fail: 0 }, at: 2 });
    expect(state.event).toBe('Финн падает без сознания');
    state = nextTurn(state);
    expect(state.turn).toBe(1);
    state = heroStatus(state, { hero: 'finn', hp: 0, max: 20, saves: { ok: 1, fail: 3 }, at: 3 });
    expect(state.event).toBe('Финн погибает');
    expect(nextTurn({ ...state, turn: 0 }).turn).toBe(2);
  });

  it('lets the DM keep a hero’s hit points when no phone tells them', () => {
    const fresh = freshFight(campaign, encounter);
    const at = (state: FightState, id: string): Fighter => {
      const found = state.fighters.find((f) => f.id === id);
      if (!found) throw new Error(`no ${id}`);
      return found;
    };
    expect(phoneSilent(at(fresh, 'finn'))).toBe(true);
    // Without the take-over a hit is only told: the book has no numbers to change.
    expect(at(damage(fresh, 'finn', 5).state, 'finn').hp).toBeNull();
    let state = keepHeroHp(fresh, 'finn', 20);
    expect(at(state, 'finn')).toMatchObject({ hp: 20, maxHp: 20, byDm: true });
    expect(keptHere(at(state, 'finn'))).toBe(true);
    expect(phoneSilent(at(state, 'finn'))).toBe(false);
    state = setTemp(state, 'finn', 4);
    state = damage(state, 'finn', 9, 'keeper').state;
    expect(at(state, 'finn')).toMatchObject({ hp: 15, temp: 0 });
    // The table hears the hit without the numbers; the summary still counts it.
    expect(state.event).toBe('Смотритель → Финн: 9 урона');
    expect(summary(state).lines.find((l) => l.name === 'Финн')?.taken).toBe(9);
    const fallen = damage(state, 'finn', 40);
    expect(fallen.fell).toBe(true);
    expect(fallen.state.event).toBe('Финн падает без сознания');
    // At 0 the hero still has turns (death saves are rolled at the table), and gets up healed.
    expect(nextTurn(fallen.state).turn).toBe(1);
    state = heal(fallen.state, 'finn', 6);
    expect(at(state, 'finn').hp).toBe(6);
    expect(state.event).toBe('Финн снова на ногах');
    expect(at(heal(state, 'finn', 99), 'finn').hp).toBe(20);
  });

  it('gives a DM-kept hero back to its phone, and takes over a silent one from its numbers', () => {
    const finn = (state: FightState): Fighter => {
      const found = state.fighters.find((f) => f.id === 'finn');
      if (!found) throw new Error('no finn');
      return found;
    };
    let state = keepHeroHp(freshFight(campaign, encounter), 'finn', 20);
    state = damage(state, 'finn', 5).state;
    state = heroStatus(
      state,
      {
        hero: 'finn',
        hp: 11,
        max: 22,
        saves: { ok: 0, fail: 0 },
        at: 1000,
      },
      0,
      true,
    ); // the DM explicitly chose this phone
    expect(state.log?.at(-1)?.text).toContain('хиты переданы телефону');
    expect(finn(state)).toMatchObject({ hp: 11, maxHp: 22, byDm: false });
    expect(keptHere(finn(state))).toBe(false);
    expect(phoneSilent(finn(state), 1000 + 60_000)).toBe(false);
    expect(phoneSilent(finn(state), 1000 + 91_000)).toBe(true);
    state = keepHeroHp(state, 'finn', 20);
    expect(finn(state)).toMatchObject({ hp: 11, maxHp: 22, byDm: true });
    // A hero kept in an earlier fight comes to the next as it left; foes are never taken over.
    const next = keepHeroHp(freshFight(campaign, encounter), 'asya', 20, 7);
    expect(next.fighters[0]).toMatchObject({ hp: 7, maxHp: 20 });
    expect(keepHeroHp(next, 'keeper', 20)).toBe(next);
  });

  it('opens a fight saved before Stage 1340 with heroes’ armour class and empty conditions', () => {
    const old = {
      encounter: 'dock',
      round: 2,
      turn: 1,
      fighters: freshFight(campaign, encounter).fighters.map((f) => ({
        id: f.id,
        name: f.name,
        side: f.side,
        img: f.img,
        x: f.x,
        y: f.y,
        init: f.init,
        hp: f.hp,
        maxHp: f.maxHp,
        ac: f.kind === 'hero' ? null : f.ac,
      })),
    };
    const state = upgradeSaved(campaign, encounter, old);
    expect(state.fighters.map((f) => [f.id, f.kind, f.ac, f.conditions])).toEqual([
      ['asya', 'hero', 14, []],
      ['finn', 'hero', 14, []],
      ['keeper', 'foe', 12, []],
    ]);
    expect([state.round, state.turn, state.log]).toEqual([2, 1, []]);
  });
});

it('takes another maximum from the phone as another sheet, not as a wound', () => {
  const finn: Fighter = {
    ...{ id: 'finn', name: 'Финн', side: 'party', img: null, x: 1, y: 1, init: 1, ac: 13 },
    ...{ hp: 24, maxHp: 24, kind: 'hero', source: 'finn', heard: 1 },
  };
  const state: FightState = { encounter: 'dock', round: 1, turn: 0, fighters: [finn] };
  const told = { hero: 'finn', saves: { ok: 0, fail: 0 }, at: 2 };
  // A bard of 24 hit points became a sorcerer of 23.
  const changed = heroStatus(state, { ...told, hp: 23, max: 23 });
  expect(changed.fighters[0]).toMatchObject({ hp: 23, maxHp: 23 });
  expect(changed.log ?? []).toEqual([]);
  // And a wound under the new maximum is a wound still.
  expect(heroStatus(state, { ...told, hp: 20, max: 23 }).log?.[0]).toMatchObject({ lost: 3 });
});
