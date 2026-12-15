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

export interface HeardTable {
  readonly level: number;
  /** This card's own hero, as the table calls it. */
  readonly name: string | null;
  /** Everyone at the table, this hero among them (ADR 0114). */
  readonly party: readonly { readonly hero: string; readonly name: string }[];
}

const MOST = 12;

export function readRemoteTable(value: unknown, campaign: string, hero: string): HeardTable | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  const { level, heroes } = m;
  if (m['v'] !== 1 || m['campaign'] !== campaign || !Array.isArray(heroes)) return null;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 20) return null;
  const party = (heroes as unknown[]).slice(0, MOST).flatMap((entry) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { hero: key, name } = entry as Record<string, unknown>;
    if (typeof key !== 'string' || !/^[a-z0-9-]{1,40}$/.test(key)) return [];
    return [{ hero: key, name: typeof name === 'string' ? cleanName(name) : '' }];
  });
  const name = party.find((one) => one.hero === hero)?.name ?? '';
  return { level, name: name || null, party };
}
