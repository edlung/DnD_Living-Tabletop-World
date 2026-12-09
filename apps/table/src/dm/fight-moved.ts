import type { Campaign, Encounter } from '../data.ts';
import { distanceFt, speedNow, type Cell } from '../fight/rules.ts';
import type { Fighter } from '../link.ts';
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
): string | null {
  const foe = figure.kind === 'hero' ? null : foeOf(campaign, encounter, figure);
  const hero = heroOf(campaign, figure);
  const speed = speedNow(
    foe?.statBlock.speedFt ?? hero?.sheet.speedFt ?? 30,
    figure.conditions ?? [],
  );
  const went = distanceFt(figure, to);
  if (went <= speed) return null;
  return `${figure.name}: ${String(went)} фт при скорости ${String(speed)} фт. Если это не рывок — «Отменить» вернёт фигуру.`;
}
