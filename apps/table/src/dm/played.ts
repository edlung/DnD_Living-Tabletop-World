import type { Campaign } from '../data.ts';
import { store } from '../html.ts';

/**
 * The steps of a scene's script the DM marked played (offline book, owner 2026-12-06, ADR 0110):
 * by the scene's key, the numbers of its steps, its read-aloud being the first when it has one.
 * Kept with the table; every book that shows the script reads and writes them here.
 */
const keyOf = (campaign: Campaign): string => `steps-played:${campaign.id}`;
const all = (campaign: Campaign) => store.get<Record<string, number[]>>(keyOf(campaign), {});

export const playedOf = (campaign: Campaign, page: string): number[] => all(campaign)[page] ?? [];

/** A press on a step's number: the mark on or off. */
export function togglePlayedStep(campaign: Campaign, page: string, n: number): boolean {
  const list = playedOf(campaign, page);
  const on = !list.includes(n);
  store.set(keyOf(campaign), {
    ...all(campaign),
    [page]: on ? [...list, n].sort((a, b) => a - b) : list.filter((x) => x !== n),
  });
  return on;
}
