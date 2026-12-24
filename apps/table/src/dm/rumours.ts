import type { Campaign } from '../data.ts';
import { store } from '../html.ts';

/**
 * What people say (`pocket.rumours`): the book gives the master one rumour at a time and remembers
 * which the table has heard, so an evening in the next month does not hear the same again.
 */
export interface Rumour {
  readonly text: string;
  readonly truth: string;
  readonly note?: string;
}

const key = (campaign: Campaign): string => `rumours:${campaign.id}`;
export const rumoursOf = (campaign: Campaign): readonly Rumour[] => campaign.pocket?.rumours ?? [];

export function rumoursTold(campaign: Campaign): readonly number[] {
  const kept = store.get<unknown>(key(campaign), []);
  const count = rumoursOf(campaign).length;
  return Array.isArray(kept)
    ? kept.filter((n): n is number => typeof n === 'number' && n >= 0 && n < count)
    : [];
}

/** Told, or taken back when the master kept it to himself. */
export function markRumour(campaign: Campaign, n: number, told: boolean): void {
  const kept = rumoursTold(campaign).filter((one) => one !== n);
  store.set(key(campaign), told ? [...kept, n] : kept);
}

/**
 * One rumour by chance: one the table has not heard while there is any, never the one that lies
 * open already. Null for a book without rumours.
 */
export function drawRumour(
  campaign: Campaign,
  open: number | null,
  chance: () => number = Math.random,
): number | null {
  const all = rumoursOf(campaign).map((_, n) => n);
  const told = rumoursTold(campaign);
  const fresh = all.filter((n) => !told.includes(n) && n !== open);
  const from = fresh.length ? fresh : all.filter((n) => n !== open);
  return from[Math.floor(chance() * from.length)] ?? open;
}

const TRUTH: Readonly<Record<string, string>> = { true: 'Правда', false: 'Ложь' };
export const truthOf = (rumour: Rumour): string => TRUTH[rumour.truth] ?? 'Отчасти правда';
