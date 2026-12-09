import type { Campaign } from '../data.ts';
import { h, icon } from '../html.ts';
import { chapterOfLeaf, type Leaf } from './leaves.ts';
import { keepPlace, placeOf } from './place.ts';

/**
 * The DM's place in the story (playtest 2026-12-09, finding 6). The book remembers the story's
 * last spread — an evening's opening, a scene, an ending — beside the open page. A spread outside
 * the story (a clue, a person, a hero, a fight before its start, a fight's summary) shows the way
 * back to it; «История» opens it; closing a fight's summary returns to it.
 */
const inStory = (leaf: Leaf | undefined): boolean =>
  leaf?.kind === 'chapter' || leaf?.kind === 'scene' || leaf?.kind === 'ending';

/** The story's last spread, or null before the table opened one. */
export const storyPlace = (campaign: Campaign, leaves: readonly Leaf[]): number | null => {
  const at = placeOf(campaign, leaves, 'story');
  return at !== null && inStory(leaves[at]) ? at : null;
};

function nameOf(campaign: Campaign, leaf: Leaf): string {
  const n = chapterOfLeaf(leaf);
  const chapter = campaign.chapters.find((c) => c.number === n);
  if (leaf.kind === 'scene') return `К сцене «${chapter?.pages[leaf.page]?.title ?? ''}»`;
  if (leaf.kind === 'ending') return `К финалу вечера ${String(n ?? '')}`;
  return `К началу вечера ${String(n ?? '')}`;
}

/**
 * Called when a spread is drawn: keeps the story's place, and outside the story puts the way back
 * at the top of the left page and beside «Закрыть итог» of a fight's summary.
 */
export function drawBack(
  campaign: Campaign,
  leaves: readonly Leaf[],
  index: number,
  leftBody: HTMLElement,
  sheetLayer: HTMLElement,
): void {
  const leaf = leaves[index];
  if (inStory(leaf)) {
    keepPlace(campaign, leaves, 'story', index);
    return;
  }
  const at = storyPlace(campaign, leaves);
  const to = at === null ? undefined : leaves[at];
  if (at === null || !to) return;
  const button = (cls: string) =>
    h`<button type="button" class="${cls}" data-act="go" data-to="${at}">${icon('left')}<span>${nameOf(campaign, to)}</span></button>`
      .text;
  leftBody.insertAdjacentHTML('afterbegin', button('back-to-story'));
  sheetLayer
    .querySelector('.fsheet.is-summary .slip-row')
    ?.insertAdjacentHTML('beforeend', button('paper-btn back-to-story-btn'));
}

/**
 * Where «История» leads: from outside the story to its last spread; inside it — and before the
 * table opened any — to the opening of the evening the ribbon or the page is in.
 */
export function storyTarget(
  campaign: Campaign,
  leaves: readonly Leaf[],
  index: number,
  ribbon: number | null,
): number {
  const at = storyPlace(campaign, leaves);
  if (at !== null && !inStory(leaves[index])) return at;
  const from = leaves[ribbon ?? index];
  const chapter = (from ? chapterOfLeaf(from) : null) ?? 1;
  return leaves.findIndex((l) => l.kind === 'chapter' && l.chapter === chapter);
}
