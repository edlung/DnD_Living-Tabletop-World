import type { Campaign } from '../data.ts';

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
