import type { Campaign, Chapter } from '../data.ts';
import { store } from '../html.ts';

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

/** The sheet of the whole story, not of one evening. */
export const isSheet = (guide: Guide): boolean => guide.title.startsWith('Лист мастера');

export function sheetOf(campaign: Campaign): Guide | undefined {
  for (const chapter of campaign.chapters) {
    const sheet = chapter.guide?.find(isSheet);
    if (sheet) return sheet;
  }
  return undefined;
}

/** The sheet's own names for what really happened, the plainest first; how to shorten the book is not it. */
const TRUTH: readonly RegExp[] = [
  /^(?:правда|тайна|что скрыто|чего книга не говорит)/i,
  /^коротко\.\s(?!(?:семь|шесть|пять|четыре) вечеров)/i,
  /^(?:(?:два|три|четыре)\s)?(?:закон|правил)/i,
];
/** What stands behind the whole story, in the words of the book's own sheet; empty when it has none. */
export function truthOf(campaign: Campaign): readonly string[] {
  const lines = (sheetOf(campaign)?.text ?? '').split('\n').map((line) => line.trim());
  for (const name of TRUTH) {
    const said = lines.filter((line) => name.test(line) && line.length > 60);
    if (said.length) return said;
  }
  return [];
}

/** The evening's other guides, on its ending: what to do when the table went another way. */
export const guidesOf = (chapter: Chapter): readonly Guide[] =>
  (chapter.guide ?? []).filter((guide) => !isSheet(guide));

/** A sheet as the master takes it out in the middle of an evening. */
export interface Sheet {
  /** Its number in the book, the same on every evening. */
  readonly n: number;
  readonly title: string;
  /** What it is called among the others: «Лист мастера», «Пир». */
  readonly name: string;
  readonly text: string;
  /** The evening it is written with. */
  readonly chapter: number;
}

/** A title says what is on the sheet after its name: «Пир: пять вспышек, четыре ложки». */
const nameOf = (title: string): string => /^(?:«[^»]*»|[^:;,«])+/.exec(title)?.[0].trim() || title;

/**
 * Every sheet of the book in the order an evening asks for them: its own, the master sheet of the
 * whole story, those of the other evenings.
 */
export function sheetsOf(campaign: Campaign, evening: number): readonly Sheet[] {
  const all = campaign.chapters
    .flatMap(({ number, guide }) => (guide ?? []).map((x) => ({ ...x, chapter: number })))
    .map((x, n): Sheet => ({ ...x, n, name: nameOf(x.title) }));
  const own = all.filter((x) => x.chapter === evening && !isSheet(x));
  const whole = all.filter(isSheet);
  return [...own, ...whole, ...all.filter((x) => !own.includes(x) && !whole.includes(x))];
}

/** The boxes a book prints on a sheet to be ticked. */
export const BOX = /\[ \]|☐|□/g;

/** A box with no word after it («Веста знает ☐.», «Клетки: ☐☐☐») stands for the words before it. */
const NAMED = /^\s?[\p{L}\d«(+−]/u;
const trimmed = (words: string): string =>
  words
    .replace(/^[\s·.,;:—]+|[\s·,;:—]+$/gu, '')
    .slice(0, 60)
    .trim();

/**
 * What each box of a sheet stands for, in their order: the words up to the next box or the end of the
 * line. A tick is kept by them, so a book whose text was mended ticks nothing it did not.
 */
export function boxesOf(text: string): readonly string[] {
  const met = new Map<string, number>();
  return text.split('\n').flatMap((line) => {
    let before = '';
    return line.split(BOX).flatMap((after, i, parts) => {
      if (i === 0) return [];
      before = trimmed(parts[i - 1] ?? '') || before;
      const words = (NAMED.test(after) && trimmed(after)) || before || '—';
      const times = (met.get(words) ?? 0) + 1;
      met.set(words, times);
      return [times > 1 ? `${words} (${String(times)})` : words];
    });
  });
}

/** What is ticked, by the title of the sheet: this table's, on this device. */
const ticksKey = (campaign: string): string => `sheet-ticks:${campaign}`;
const strings = (list: unknown): readonly string[] =>
  Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
function kept(campaign: string): Record<string, unknown> {
  const all = store.get<unknown>(ticksKey(campaign), null);
  return all && typeof all === 'object' && !Array.isArray(all) ? { ...all } : {};
}
export const ticksOf = (campaign: string, title: string): readonly string[] =>
  strings(kept(campaign)[title]);

export function toggleTick(campaign: string, title: string, box: string): void {
  const all = kept(campaign);
  const now = strings(all[title]);
  all[title] = now.includes(box) ? now.filter((x) => x !== box) : [...now, box];
  store.set(ticksKey(campaign), all);
}
