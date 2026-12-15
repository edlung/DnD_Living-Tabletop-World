import type { Campaign } from '../data.ts';
import type { Html } from '../html.ts';

/**
 * The order of the DM's book (docs/OFFLINE_TABLE_PLAN.md §2): the beginning, the story evening by
 * evening (opening, scenes, ending), then the parts the DM reaches for during play — the world, the
 * people, the heroes, the fights, the clues and handouts, the reference. One leaf is one spread.
 */
export type Leaf =
  | { readonly kind: 'title' }
  | { readonly kind: 'contents' }
  | { readonly kind: 'chapter'; readonly chapter: number }
  | { readonly kind: 'scene'; readonly chapter: number; readonly page: number }
  | { readonly kind: 'ending'; readonly chapter: number }
  | { readonly kind: 'world' }
  | { readonly kind: 'people'; readonly index: number }
  | { readonly kind: 'heroes'; readonly index: number }
  /** A hero's path (ADR 0114), one spread for each hero at the table. */
  | { readonly kind: 'growth'; readonly hero: string }
  | { readonly kind: 'fight'; readonly encounter: string }
  | { readonly kind: 'clues' }
  /** The reference: its own spread, then «Как вести игру» (`rules`, offline Stage 1480). */
  | { readonly kind: 'reference'; readonly rules?: true };

export interface SpreadView {
  /** The running head: where in the book this is. */
  readonly head: string;
  readonly left: Html;
  readonly right: Html;
  /** One sheet across both pages instead of them: a started fight (ADR 0078 §1). */
  readonly sheet?: Html;
}

export function leavesOf(campaign: Campaign): Leaf[] {
  const leaves: Leaf[] = [{ kind: 'title' }, { kind: 'contents' }];
  for (const chapter of campaign.chapters) {
    leaves.push({ kind: 'chapter', chapter: chapter.number });
    chapter.pages.forEach((_page, page) => {
      leaves.push({ kind: 'scene', chapter: chapter.number, page });
    });
    leaves.push({ kind: 'ending', chapter: chapter.number });
  }
  leaves.push({ kind: 'world' });
  for (let index = 0; index < campaign.people.length; index += 2)
    leaves.push({ kind: 'people', index });
  for (let index = 0; index < campaign.heroes.length; index += 2)
    leaves.push({ kind: 'heroes', index });
  for (const hero of campaign.heroes)
    if (campaign.growth?.heroes[hero.key]) leaves.push({ kind: 'growth', hero: hero.key });
  for (const encounter of campaign.encounters)
    leaves.push({ kind: 'fight', encounter: encounter.key });
  leaves.push({ kind: 'clues' }, { kind: 'reference' }, { kind: 'reference', rules: true });
  return leaves;
}

/** The bookmarks on the book's edge: a part, its campaign-drawn icon, the leaf it opens. */
export interface Bookmark {
  readonly id: string;
  readonly label: string;
  readonly material: string;
  readonly test: (leaf: Leaf) => boolean;
}

export const BOOKMARKS: readonly Bookmark[] = [
  {
    id: 'start',
    label: 'Начало',
    material: 'part-table',
    test: (l) => l.kind === 'title',
  },
  {
    id: 'story',
    label: 'История',
    material: 'part-story',
    test: (l) => l.kind === 'chapter' || l.kind === 'scene' || l.kind === 'ending',
  },
  { id: 'world', label: 'Мир', material: 'part-world', test: (l) => l.kind === 'world' },
  { id: 'people', label: 'Люди', material: 'part-hero', test: (l) => l.kind === 'people' },
  {
    id: 'heroes',
    label: 'Герои',
    material: 'part-heroes',
    test: (l) => l.kind === 'heroes' || l.kind === 'growth',
  },
  { id: 'fights', label: 'Бои', material: 'part-scene', test: (l) => l.kind === 'fight' },
  { id: 'clues', label: 'Улики', material: 'part-journal', test: (l) => l.kind === 'clues' },
  {
    id: 'reference',
    label: 'Справочник',
    material: 'part-rules',
    test: (l) => l.kind === 'reference',
  },
];

/** The chapter a leaf belongs to (for the running head and the TV's map), or null. */
export function chapterOfLeaf(leaf: Leaf | undefined): number | null {
  if (!leaf) return null;
  return leaf.kind === 'chapter' || leaf.kind === 'scene' || leaf.kind === 'ending'
    ? leaf.chapter
    : null;
}
