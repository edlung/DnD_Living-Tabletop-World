import type { Campaign, Encounter } from '../data.ts';
import type { FightState, Fighter } from '../link.ts';
import { roll, type Words, cryptoWords } from '../roll.ts';
import { initiativeRoll } from '../fight/initiative.ts';

export function freshFight(campaign: Campaign, encounter: Encounter): FightState {
  const fighters: Fighter[] = encounter.combatants.map((c) => {
    const hero = campaign.heroes.find((x) => x.key === c.entity);
    const foe = encounter.foes[c.entity];
    return {
      id: c.entity,
      name: hero?.name ?? foe?.name ?? c.entity,
      side: c.side,
      img: hero ? (hero.mini?.src ?? hero.img?.thumb ?? null) : (foe?.token?.src ?? null),
      x: c.position.x,
      y: c.position.y,
      init: 0,
      hp: foe ? foe.statBlock.hitPoints.max : null,
      maxHp: foe ? foe.statBlock.hitPoints.max : null,
      ac: foe ? foe.statBlock.armorClass : (hero?.sheet.armorClass ?? null),
      kind: hero ? 'hero' : 'foe',
      source: c.entity,
      conditions: [],
    };
  });
  return { encounter: encounter.key, round: 1, turn: 0, fighters, log: [], event: null };
}

/** A saved fight with every figure's picture taken from the book as it is now (a book's art can change). */
export function withCurrentArt(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
): FightState {
  const art = new Map(freshFight(campaign, encounter).fighters.map((f) => [f.id, f.img]));
  return {
    ...state,
    fighters: state.fighters.map((f) => ({
      ...f,
      img: art.has(f.id) ? (art.get(f.id) ?? null) : f.img,
    })),
  };
}

/**
 * A saved fight as Stage 1340 reads it (ADR 0078 §8): the book's current pictures, and what a fight
 * saved by Stage 1250 lacks — what each figure is, its conditions, the log, a hero's armour class.
 */
export function upgradeSaved(
  campaign: Campaign,
  encounter: Encounter,
  state: FightState,
): FightState {
  const art = withCurrentArt(campaign, encounter, state);
  return {
    ...art,
    fighters: art.fighters.map((f) => {
      const hero = campaign.heroes.find((h) => h.key === (f.source ?? f.id));
      return {
        ...f,
        // A hero's name as the table has it now (offline Stage 1490).
        name: hero?.name ?? f.name,
        kind: f.kind ?? (hero ? 'hero' : 'foe'),
        source: f.source ?? f.id,
        conditions: f.conditions ?? [],
        ac: f.ac ?? hero?.sheet.armorClass ?? null,
      };
    }),
    log: state.log ?? [],
    event: state.event ?? null,
  };
}

/** The grid a fight is played on: its battle map's, or the battlefield's when there is no map. */
export function gridOf(encounter: Encounter): readonly [number, number] {
  return encounter.map?.grid ?? [encounter.battlefield.width, encounter.battlefield.height];
}

/** Rolls initiative for everyone and orders the fight by it. */
export function rollInitiative(
  campaign: Campaign,
  encounter: Encounter,
  words: Words = cryptoWords,
): FightState {
  const state = freshFight(campaign, encounter);
  const rolled = state.fighters.map((f) => {
    const hero = campaign.heroes.find((x) => x.key === f.id);
    const spec = initiativeRoll(
      hero?.sheet ?? encounter.foes[f.id]?.statBlock.initiativeBonus ?? 0,
    );
    const init = roll(spec, words).total;
    return { fighter: { ...f, init }, bonus: spec.modifier };
  });
  rolled.sort(
    (a, b) =>
      b.fighter.init - a.fighter.init ||
      b.bonus - a.bonus ||
      Number(b.fighter.side === 'party') - Number(a.fighter.side === 'party'),
  );
  return { ...state, fighters: rolled.map((r) => r.fighter) };
}
