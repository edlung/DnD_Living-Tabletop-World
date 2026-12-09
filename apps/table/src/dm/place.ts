import type { Campaign } from '../data.ts';
import { store } from '../html.ts';
import { leafKey } from './find.ts';
import type { Leaf } from './leaves.ts';

/**
 * Where the book was left — the open page and the ribbon — kept by the spread's own key beside its
 * number (offline Stage 1540). The number alone pointed at another spread once the book's leaves
 * moved: another party size adds heroes' spreads before the fights, a newer version of a book may
 * add a scene. The key finds the same spread again; the number is the fallback for a place kept
 * before this stage, and for a spread the book no longer has.
 */
/** `story`: the story's last spread, for the way back to it (`back.ts`). */
export type Place = 'page' | 'ribbon' | 'story';

export function placeOf(campaign: Campaign, leaves: readonly Leaf[], place: Place): number | null {
  const key = store.get<string | null>(`${place}key:${campaign.id}`, null);
  const byKey = key === null ? -1 : leaves.findIndex((leaf) => leafKey(leaf) === key);
  if (byKey >= 0) return byKey;
  const index = store.get<number | null>(`${place}:${campaign.id}`, null);
  return typeof index === 'number' && index >= 0 ? Math.min(index, leaves.length - 1) : null;
}

export function keepPlace(
  campaign: Campaign,
  leaves: readonly Leaf[],
  place: Place,
  index: number,
): void {
  const leaf = leaves[index];
  if (!leaf) return;
  store.set(`${place}:${campaign.id}`, index);
  store.set(`${place}key:${campaign.id}`, leafKey(leaf));
}
