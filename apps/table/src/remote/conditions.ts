import { isCondition, type Condition } from '../fight/conditions.ts';

/**
 * The heroes' conditions from the DM's fight to the players' cards (offline Stage 1400, ADR 0084):
 * one message for the book's heroes, each with its conditions (rounds left or none) and whether it
 * concentrates. The card trusts neither the relay nor the book: it takes its own hero only, known
 * conditions only and small whole numbers.
 */
export interface HeroConditions {
  readonly hero: string;
  readonly conditions: readonly Condition[];
  readonly concentrating: boolean;
}

export interface RemoteConditions {
  readonly v: 1;
  readonly campaign: string;
  readonly heroes: readonly HeroConditions[];
}

export function readRemoteConditions(
  value: unknown,
  campaign: string,
  hero: string,
): { readonly conditions: readonly Condition[]; readonly concentrating: boolean } | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  if (m['v'] !== 1 || m['campaign'] !== campaign || !Array.isArray(m['heroes'])) return null;
  const mine = (m['heroes'] as unknown[]).find(
    (h) => typeof h === 'object' && h !== null && (h as Record<string, unknown>)['hero'] === hero,
  ) as Record<string, unknown> | undefined;
  if (!mine) return { conditions: [], concentrating: false };
  const list = Array.isArray(mine['conditions']) ? (mine['conditions'] as unknown[]) : [];
  const conditions: Condition[] = [];
  for (const c of list) {
    if (typeof c !== 'object' || c === null) continue;
    const { id, rounds } = c as Record<string, unknown>;
    if (typeof id !== 'string' || !isCondition(id)) continue;
    const r =
      rounds === null
        ? null
        : typeof rounds === 'number' && Number.isInteger(rounds) && rounds >= 0 && rounds <= 1000
          ? rounds
          : undefined;
    if (r !== undefined) conditions.push({ id, rounds: r });
  }
  return { conditions, concentrating: mine['concentrating'] === true };
}
