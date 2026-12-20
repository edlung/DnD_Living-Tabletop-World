import { cleanName } from '../hero-names.ts';

/**
 * The table's word from the DM's book to the players' cards (offline Stage 1490, ADR 0091): the
 * level the table has reached and the heroes' names as the book has them now. The card trusts
 * neither the relay nor the book: its own book only, a level in range, its own hero's name, short.
 */
export interface RemoteTable {
  readonly v: 1;
  readonly campaign: string;
  readonly level: number;
  readonly heroes: readonly { readonly hero: string; readonly name: string }[];
}

export function readRemoteTable(
  value: unknown,
  campaign: string,
  hero: string,
): { readonly level: number; readonly name: string | null } | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  const { level, heroes } = m;
  if (m['v'] !== 1 || m['campaign'] !== campaign || !Array.isArray(heroes)) return null;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 20) return null;
  const mine = (heroes as unknown[]).find(
    (h) => typeof h === 'object' && h !== null && (h as Record<string, unknown>)['hero'] === hero,
  ) as Record<string, unknown> | undefined;
  const name = typeof mine?.['name'] === 'string' ? cleanName(mine['name']) : '';
  return { level, name: name || null };
}
