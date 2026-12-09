import type { FightState } from '../link.ts';

/**
 * The fight's summary (ADR 0078 §6), read from its log: how many rounds, who fell, and the damage
 * each figure dealt and took. A figure that left the fight keeps its line by its log's name.
 *
 * What a figure took is what came off its hit points (playtest 2026-12-09, finding 12): for a hero
 * whose phone keeps them the DM's number is only said (`declared`), and the phone's own word
 * (`lost`) is what counts. A hero who fell and stood up is not among the fallen.
 */
export interface SummaryLine {
  readonly id: string;
  readonly name: string;
  readonly side: string;
  readonly dealt: number;
  readonly taken: number;
  /** Said to a phone's hero and not confirmed by the phone's own count; 0 when they agree. */
  readonly declared: number;
  /** Fell at some moment of the fight. */
  readonly fell: boolean;
  /** Down when the fight ended. */
  readonly down: boolean;
}

export interface Summary {
  readonly rounds: number;
  readonly lines: readonly SummaryLine[];
  readonly fallen: readonly string[];
}

const add = (map: Map<string, number>, key: string, n: number) =>
  map.set(key, (map.get(key) ?? 0) + n);

export function summary(state: FightState): Summary {
  const dealt = new Map<string, number>();
  const taken = new Map<string, number>();
  const said = new Map<string, number>();
  const lost = new Map<string, number>();
  const fell = new Set<string>();
  for (const line of state.log ?? []) {
    if (line.amount !== undefined) {
      if (line.by) add(dealt, line.by, line.amount);
      if (line.to) add(line.declared ? said : taken, line.to, line.amount);
    }
    if (line.accepted !== undefined && line.to) add(lost, line.to, line.accepted);
    if (line.lost !== undefined && line.to) add(lost, line.to, line.lost);
    if (line.fell) fell.add(line.fell);
  }
  const lines = state.fighters.map((f) => {
    const off = lost.get(f.id) ?? 0;
    const told = said.get(f.id) ?? 0;
    const down = f.hp !== null && f.hp <= 0;
    return {
      id: f.id,
      name: f.name,
      side: f.side,
      dealt: dealt.get(f.id) ?? 0,
      taken: (taken.get(f.id) ?? 0) + off,
      declared: told === off ? 0 : told,
      fell: fell.has(f.id) || (f.kind !== 'hero' && down),
      down,
    };
  });
  return {
    rounds: state.round,
    lines,
    fallen: lines.filter((l) => l.down).map((l) => l.name),
  };
}

/** The last cell of a line: down, or fell and stood up. */
export function fate(line: SummaryLine, hero: boolean): string {
  if (line.down) return hero ? 'без сознания' : 'пал';
  return line.fell ? 'снова на ногах' : '';
}
