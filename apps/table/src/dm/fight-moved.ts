import type { Campaign, Encounter } from '../data.ts';
import { distanceFt, moveCost, speedNow, type Cell } from '../fight/rules.ts';
import type { FightState, Fighter } from '../link.ts';
import { gridOf, isOut, isDown } from './fight-state.ts';
import { foeOf, heroOf } from './fight-attacks.ts';

/**
 * A word when the acting figure is dropped farther than it can go in one move (playtest
 * 2026-12-09, finding 19). The book does not forbid it — a Dash, a spell or the DM's own ruling
 * may allow it — but it no longer passes in silence. Null when the move is within the speed.
 */
export function farMove(
  campaign: Campaign,
  encounter: Encounter,
  figure: Fighter,
  to: Cell,
  cost = distanceFt(figure, to),
): string | null {
  const foe = figure.kind === 'hero' ? null : foeOf(campaign, encounter, figure);
  const hero = heroOf(campaign, figure);
  const speed = speedNow(
    foe?.statBlock.speedFt ?? hero?.sheet.speedFt ?? 30,
    figure.conditions ?? [],
  );
  const went = (figure.walked ?? 0) + cost;
  if (went <= speed * (figure.dash ? 2 : 1)) return null;
  return `${figure.name}: ${String(went)} фт при скорости ${String(speed)} фт. Если это не рывок — «Отменить» вернёт фигуру.`;
}

export function segment(
  state: FightState,
  encounter: Encounter,
  figure: Fighter,
  to: Cell,
  grid: readonly [number, number] = gridOf(encounter),
): number {
  const others = state.fighters.filter((f) => f.id !== figure.id && !isOut(f));
  return moveCost(figure, to, {
    width: grid[0],
    height: grid[1],
    difficult: encounter.battlefield.difficult ?? [],
    blocked: others.filter((f) => f.side !== figure.side && !isDown(f)),
    taken: others,
  });
}
export function allowMove(state: FightState, id: string, dash: boolean): FightState {
  return {
    ...state,
    fighters: state.fighters.map((f, i) => {
      if (i !== state.turn || f.id !== id) return f;
      if (dash) return { ...f, dash: true };
      return { ...f, walked: Math.max(0, (f.walked ?? 0) - (f.lastMove ?? 0)), lastMove: 0 };
    }),
  };
}
