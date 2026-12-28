import { castView } from '../../dm/call.ts';
import { forgetShown } from '../../dm/journal.ts';
import { handoutPages } from '../../handout-pages.ts';
import { current, show, type TvView } from '../../link.ts';
import { h, raw, type Html } from '../../html.ts';
import { ink, seal, type Look, type Press } from '../kit.ts';
import { same } from './plate.ts';
import type { Desk } from './desk.ts';

/**
 * What the master lays on the table and takes back. A picture pressed once more leaves the table,
 * and what lay there before comes back: a wrong press is mended where it was made.
 */
const pagesOf = (desk: Desk, view: TvView): number =>
  view.kind === 'handout'
    ? handoutPages(desk.campaign.handouts.find((x) => x.key === view.handout)?.text).length
    : 1;

export const lies = (desk: Desk): TvView =>
  current(desk.campaign.id)?.view ?? ({ kind: 'cover' } as const);

/** Whether this lies on the table now; a letter does with any of its pages. */
export const onTable = (desk: Desk, view: TvView): boolean => {
  const now = lies(desk);
  return view.kind === 'handout' && now.kind === 'handout'
    ? now.handout === view.handout
    : same(now, view);
};

/** Lays the view on the table; one that lies there already is taken away. */
export function layOnTable(desk: Desk, view: TvView, say: (text: string) => void): void {
  const { ui, campaign } = desk;
  // A long letter goes on to its next page instead.
  if (onTable(desk, view) && pagesOf(desk, view) < 2) {
    takeBack(desk);
    return;
  }
  const now = lies(desk);
  if (!onTable(desk, view) && now.kind !== 'fight') ui.before = now;
  show(campaign.id, castView(campaign, view, say));
}

/** Brings back what lay on the table before the last picture; the cover when nothing did. */
export function takeBack(desk: Desk): void {
  const to = desk.ui.before ?? { kind: 'cover' as const };
  desk.ui.before = null;
  forgetShown(desk.campaign);
  show(desk.campaign.id, to, null, 'undone');
}

const cast = (view: TvView): Press => ({ act: 'cast', data: { view: JSON.stringify(view) } });
/** What a press does while the thing lies on the table: a long letter is turned, all else is taken away. */
function again(desk: Desk, view: TvView): string {
  const pages = pagesOf(desk, view);
  if (pages < 2) return 'Убрать со стола';
  const now = lies(desk);
  const next = (((now.kind === 'handout' && now.page) || 0) + 1) % pages;
  return `Показать лист ${String(next + 1)} из ${String(pages)}`;
}
const away = (desk: Desk, view: TvView): Html =>
  onTable(desk, view) && pagesOf(desk, view) > 1
    ? ink({ act: 'g-back-view' }, 'Убрать со стола', { mark: 'turn', key: 'away' })
    : raw('');

/** The seal that shows a thing to everybody; it says when the thing lies there, and takes it away. */
export const castSeal = (desk: Desk, view: TvView, words: string, wax: string, key: string): Html =>
  h`${seal(cast(view), onTable(desk, view) ? again(desk, view) : words, wax, { big: true, key })}${away(desk, view)}`;
/** The same as a line of ink. */
export const castInk = (
  desk: Desk,
  view: TvView,
  words: string,
  o: Look & { readonly mark?: string } = {},
): Html =>
  h`${ink(cast(view), onTable(desk, view) ? again(desk, view) : words, { mark: 'eye', ...o })}${away(desk, view)}`;
