import type { Campaign } from '../data.ts';
import type { Leaf } from './leaves.ts';
import { placeOf } from './place.ts';

/**
 * The DM's place in the story (playtest 2026-12-09, finding 6). The book remembers the story's
 * last spread — an evening's opening, a scene, an ending — beside the open page. A spread outside
 * the story (a clue, a person, a hero, a fight before its start) shows the way back to it; «История» opens it; closing a fight's summary returns to it.
 */
const inStory = (leaf: Leaf | undefined): boolean =>
  leaf?.kind === 'chapter' || leaf?.kind === 'scene' || leaf?.kind === 'ending';

/** The story's last spread, or null before the table opened one. */
export const storyPlace = (campaign: Campaign, leaves: readonly Leaf[]): number | null => {
  const at = placeOf(campaign, leaves, 'story');
  return at !== null && inStory(leaves[at]) ? at : null;
};
