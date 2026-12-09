import type { FightState } from '../link.ts';
import { keptHere } from './fight-state.ts';

/**
 * The damage a change of the fight dealt heroes whose hit points their phones keep (playtest
 * 2026-12-09, finding 3): the log's new lines with an amount for such a hero. A line is new when
 * the state before did not hold it — a step taken back adds none, so nothing is sent twice.
 */
export interface HeroHurt {
  /** The hero's key in the book. */
  readonly hero: string;
  readonly id?: string;
  readonly amount: number;
  /** Who dealt it, by the figure's name. */
  readonly by?: string;
}

export function hurtsOf(before: FightState | null, after: FightState): HeroHurt[] {
  const known = new Set(before?.log ?? []);
  const ids = new Set((before?.log ?? []).map((line) => line.hurtId).filter(Boolean));
  const hurts: HeroHurt[] = [];
  for (const line of after.log ?? []) {
    if (
      known.has(line) ||
      (line.hurtId && ids.has(line.hurtId)) ||
      !line.to ||
      !line.amount ||
      line.accepted !== undefined
    )
      continue;
    const target = after.fighters.find((f) => f.id === line.to);
    if (!target || target.kind !== 'hero' || keptHere(target)) continue;
    const by = after.fighters.find((f) => f.id === line.by)?.name;
    hurts.push({
      ...(line.hurtId ? { id: line.hurtId } : {}),
      hero: target.source ?? target.id,
      amount: line.amount,
      ...(by ? { by } : {}),
    });
  }
  return hurts;
}
