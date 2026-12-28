import { rolledBackOffers } from './fight-receipts.ts';
import type { Hero } from '../data.ts';
import type { FightState, Fighter } from '../link.ts';
import { write } from './fight-state.ts';

/**
 * Mending a fight (offline Stage 1460): the DM's mistakes are his to take back. An initiative
 * rolled with real dice is typed over the book's; a step is undone to the state before it, keeping
 * what the players' phones have said since; a hero taken out by mistake joins again. Pure, so the
 * rules are tested.
 */

/** Nobody has acted yet: the order may still be anything. */
export const orderIsFresh = (state: FightState): boolean =>
  state.round === 1 &&
  state.turn === 0 &&
  !state.log?.some((line) => line.public) &&
  !state.fighters.some((x) => x.walked);

/**
 * An initiative typed by the DM: the order follows it, the turn stays with the figure that has it —
 * unless nobody has acted yet: then the first of the new order begins (a table with real dice types
 * its numbers over the book's, and must not lose the first round to it).
 */
export function setInitiative(state: FightState, id: string, init: number): FightState {
  const f = state.fighters.find((x) => x.id === id);
  const value = Math.max(0, Math.round(init));
  if (!f || f.init === value) return state;
  const active = state.fighters[state.turn]?.id;
  const fighters = state.fighters
    .map((x, at) => ({ x: x.id === id ? { ...x, init: value } : x, at }))
    .sort((a, b) => b.x.init - a.x.init || a.at - b.at)
    .map((entry) => entry.x);
  const turn = orderIsFresh(state)
    ? 0
    : Math.max(
        0,
        fighters.findIndex((x) => x.id === active),
      );
  return write({ ...state, fighters, turn }, { text: `${f.name}: инициатива ${String(value)}` });
}

/**
 * The state before the DM's last step, with what the phones said since kept: a hero's hit points
 * and death saves are its player's, never the DM's to undo.
 */
export function stepBack(before: FightState, now: FightState): FightState {
  const withdrawn = [
    ...(now.withdrawn ?? []),
    ...rolledBackOffers(before, now)
      .filter((row) => row.lost === undefined)
      .map(({ id, hero }) => ({ id, hero })),
  ].slice(-128);
  const current = new Map(now.fighters.map((f) => [f.id, f]));
  const log = before.log ?? [];
  const acknowledged = new Map(
    (now.log ?? []).filter((l) => l.hurtId && l.accepted !== undefined).map((l) => [l.hurtId, l]),
  );
  const previousIds = new Set(log.map((l) => l.hurtId));
  const phoneLines = (now.log ?? []).filter((l) =>
    l.hurtId
      ? l.accepted !== undefined && !previousIds.has(l.hurtId)
      : l.lost !== undefined && !log.includes(l),
  );
  return {
    ...before,
    withdrawn,
    log: [...log.map((l) => (l.hurtId ? (acknowledged.get(l.hurtId) ?? l) : l)), ...phoneLines],
    fighters: before.fighters.map((f): Fighter => {
      const live = current.get(f.id);
      if (f.kind !== 'hero' || !live || live.byDm || live.heard === undefined) return f;
      return {
        ...f,
        hp: live.hp,
        temp: live.temp ?? 0,
        byDm: false,
        manual: false,
        maxHp: live.maxHp,
        heard: live.heard,
        ...(live.saves ? { saves: live.saves } : {}),
      };
    }),
  };
}

/** What a step did, in the log's own words, for the line that says it was undone. */
export function whatWas(before: FightState, now: FightState): string | null {
  const was = before.log?.length ?? 0;
  const lines = (now.log ?? []).slice(was);
  if (now.round !== before.round || now.turn !== before.turn) {
    const moved = now.fighters[now.turn]?.name;
    if (
      lines.length === 0 ||
      lines.every((l) => /^Раунд \d+$/.test(l.text) || / прошло$/.test(l.text))
    )
      return moved ? `переход хода (ходил бы: ${moved})` : 'переход хода';
  }
  return lines[0]?.text ?? null;
}

/** A hero taken out of the fight comes back at `cell`, placed in the order by its initiative. */
export function heroJoins(
  state: FightState,
  hero: Hero,
  cell: { x: number; y: number },
  init: number,
): FightState {
  if (state.fighters.some((f) => (f.source ?? f.id) === hero.key)) return state;
  const fighter: Fighter = {
    id: hero.key,
    name: hero.name,
    side: 'party',
    img: hero.mini?.src ?? hero.img?.thumb ?? null,
    x: cell.x,
    y: cell.y,
    init,
    hp: null,
    maxHp: null,
    ac: hero.sheet.armorClass,
    kind: 'hero',
    source: hero.key,
    conditions: [],
  };
  let at = state.fighters.findIndex((f) => f.init < init);
  if (at < 0) at = state.fighters.length;
  const fighters = [...state.fighters.slice(0, at), fighter, ...state.fighters.slice(at)];
  const turn = at <= state.turn && state.fighters.length > 0 ? state.turn + 1 : state.turn;
  // Whoever was in it before comes back; a newcomer comes in.
  const was = (state.log ?? []).some((line) => line.text.includes(hero.name));
  return write(
    { ...state, fighters, turn },
    {
      text: `${hero.name} ${was ? 'возвращается' : 'вступает'} в бой (инициатива ${String(init)})`,
      public: true,
    },
  );
}
