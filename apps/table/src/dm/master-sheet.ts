import type { Campaign, Chapter } from '../data.ts';

/**
 * The book's master sheet (stage C of reports/CAMPAIGN_LIBRARY_REVIEW_2026-12-21.md): the clock, the
 * opponent's moves, the counters and what decides the ending, in one place for the whole campaign.
 * A book writes it as a guide entry whose title begins with «Лист мастера», one short section a
 * line («Часы. …»). The other guides stand on their evening's ending; the sheet is wanted on every
 * evening, so it stands under «Начало» and on each evening's opening instead.
 */
interface Guide {
  readonly title: string;
  readonly text: string;
}

const isSheet = (guide: Guide): boolean => guide.title.startsWith('Лист мастера');

export function sheetOf(campaign: Campaign): Guide | undefined {
  for (const chapter of campaign.chapters) {
    const sheet = chapter.guide?.find(isSheet);
    if (sheet) return sheet;
  }
  return undefined;
}

/** The evening's other guides, on its ending: what to do when the table went another way. */
export const guidesOf = (chapter: Chapter): readonly Guide[] =>
  (chapter.guide ?? []).filter((guide) => !isSheet(guide));
