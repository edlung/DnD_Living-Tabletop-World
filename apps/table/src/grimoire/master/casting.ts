import { castView } from '../../dm/call.ts';
import { handoutPages } from '../../handout-pages.ts';
import { current, show, type TvView } from '../../link.ts';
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

/** Lays the view on the table; one that lies there already is taken away. */
export function layOnTable(desk: Desk, view: TvView, say: (text: string) => void): void {
  const now = lies(desk);
  const { ui, campaign } = desk;
  // A long letter goes on to its next page instead.
  if (same(now, view) && pagesOf(desk, view) < 2) {
    takeBack(desk);
    return;
  }
  if (!same(now, view) && now.kind !== 'fight') ui.before = now;
  show(campaign.id, castView(campaign, view, say));
}

/** Brings back what lay on the table before the last picture; the cover when nothing did. */
export function takeBack(desk: Desk): void {
  const to = desk.ui.before ?? { kind: 'cover' as const };
  desk.ui.before = null;
  show(desk.campaign.id, to);
}
