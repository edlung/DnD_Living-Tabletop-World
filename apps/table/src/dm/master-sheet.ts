import type { Campaign, Chapter } from '../data.ts';
import { h, paragraphs, raw, type Html } from '../html.ts';
import { dmText } from './cards.ts';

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

/** A section's name at the start of its line: «Часы. », «Короткий прогон: ». */
const LABEL = /^([А-ЯЁ][^.:!?«»]{1,40})[.:]\s+(?=\S)/u;

export function masterSheet(campaign: Campaign): Html {
  const sheet = sheetOf(campaign);
  if (!sheet) return raw('');
  const lines = sheet.text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return h`<details class="dm-note master-sheet"><summary>${sheet.title}</summary>${lines.map(
    (line) => {
      const label = lines.length > 1 ? LABEL.exec(line) : null;
      return label
        ? h`<section><h4>${label[1]}</h4>${dmText(line.slice(label[0].length))}</section>`
        : dmText(line);
    },
  )}</details>`;
}

/** The evening's other guides, on its ending: what to do when the table went another way. */
export function eveningGuides(chapter: Chapter): Html {
  const guides = (chapter.guide ?? []).filter((guide) => !isSheet(guide));
  if (!guides.length) return raw('');
  return h`<section><h3>Если пошло иначе</h3>${guides.map(
    (guide) => h`<div class="guide"><b>${guide.title}.</b>${paragraphs(guide.text)}</div>`,
  )}</section>`;
}
