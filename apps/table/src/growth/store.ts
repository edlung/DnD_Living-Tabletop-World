import type { Campaign } from '../data.ts';
import { store } from '../html.ts';
import { readOwn, take, type Refusal, type Step } from './rows.ts';
import type { GrowthRows } from './types.ts';

/**
 * What a table has played of its heroes' paths, on this device: one record a book and group, so a
 * book and a card on the same device read the same, and the state file carries it.
 */
export const growthKey = (campaign: string): string => `growth:${campaign}`;

export const NO_ROWS: GrowthRows = { heroes: {}, pacts: {} };

export function rowsOf(campaign: Campaign): GrowthRows {
  if (!campaign.growth) return NO_ROWS;
  const own = readOwn(campaign.growth, store.get<unknown>(growthKey(campaign.id), null));
  if (own.mended) keepRows(campaign, own.rows);
  return own.rows;
}

export function keepRows(campaign: Campaign, rows: GrowthRows): void {
  store.set(growthKey(campaign.id), rows);
}

/** Takes a step and keeps it: null when it was taken, or why not. */
export function step(campaign: Campaign, what: Step, page?: string): Refusal | null {
  if (!campaign.growth) return 'closed';
  const next = take(campaign.growth, rowsOf(campaign), what, Date.now(), page);
  if (typeof next === 'string') return next;
  keepRows(campaign, next);
  return null;
}
