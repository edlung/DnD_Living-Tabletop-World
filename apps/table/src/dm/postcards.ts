import type { Campaign } from '../data.ts';
import { bookOf } from '../groups.ts';
import { h, store, type Html } from '../html.ts';
import { castButton } from './cards.ts';
import { journalOf, type JournalLine } from './journal.ts';
import { recordedOutcomes } from './outcome.ts';
import { fullPages, outcomePages, type Told } from './told.ts';

/** What the table decided, in full, on pages the master reads before they are shown. */
export function decisionPreview(campaign: Campaign, lines: readonly JournalLine[]): Html | '' {
  const pages = outcomePages(campaign, lines);
  return pages.length
    ? h`<details class="dm-note decision-pages"><summary>Решения стола · просмотр перед показом (${pages.length})</summary>${pages.map(
        (page) => h`<article class="decision-sheet"><strong>${page.title}</strong>
  ${page.lines.map((line) => h`<p>${line}</p>`)}
  ${castButton(page, 'Положить на стол', 'is-wide', page.title)}</article>`,
      )}</details>`
    : '';
}

/**
 * The lighthouse ends with three postcards from the future: snails hand them over one by one, and
 * their words are what this table did. The book offers its decisions; the master writes the letters.
 */
export const CARDS = 3;
export const POSTCARD_MAX = 1200;
export const hasPostcards = (campaign: Campaign, chapter: number, page: number): boolean =>
  bookOf(campaign.id) === 'lighthouse' && chapter === 12 && page === 0;

export function postcardDefaults(campaign: Campaign, lines: readonly JournalLine[]): string[] {
  const decisions = recordedOutcomes(campaign, lines);
  const islands = campaign.chapters
    .filter((c) => c.freeOrder)
    .flatMap((c) =>
      recordedOutcomes(campaign, lines, c.number)
        .filter((d) => decisions.includes(d))
        .slice(-1),
    );
  const defaults = [...new Set([...islands, ...decisions])];
  return Array.from({ length: CARDS }, (_, i) => defaults[i] ?? '');
}
/** One postcard as the table reads it: a long one goes on over more pages. */
export const postcardPages = (words: string, i: number): Told[] =>
  fullPages(`Открытка ${String(i + 1)} из будущего`, [words]);

const key = (id: string) => 'postcards:' + id;
export function postcardsOf(campaign: Campaign): string[] {
  const kept = store.get<string[] | null>(key(campaign.id), null);
  return kept ?? postcardDefaults(campaign, journalOf(campaign));
}
export function writePostcard(campaign: Campaign, i: number, words: string): void {
  const all = postcardsOf(campaign);
  all[i] = words.slice(0, POSTCARD_MAX);
  store.set(key(campaign.id), all);
}
