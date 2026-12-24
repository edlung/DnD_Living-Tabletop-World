import type { Campaign } from '../data.ts';
import { handoutPages } from '../handout-pages.ts';
import { current, show, type TvView } from '../link.ts';
import { callTitle } from './evening-extras.ts';

/**
 * «Позвать к броску на ТВ»: the call laid over what the TV shows now, named by the pressed
 * button's own data (a skill, an ability, a saving throw). False when the button names no roll.
 */
export function callOnTv(campaign: string, data: DOMStringMap): boolean {
  const title = callTitle(data);
  if (!title) return false;
  const now = current(campaign);
  const view: TvView = now?.campaign === campaign ? now.view : { kind: 'cover' };
  show(campaign, view, { title, detail: 'Бросают те, кого назовёт мастер' });
  return true;
}

/**
 * What a press of «На ТВ» sends: the view as it is, and for a handout of several pages its next
 * page when that handout is what the TV shows now (playtest 2026-12-09, finding 18).
 */
export function castView(campaign: Campaign, view: TvView, say: (text: string) => void): TvView {
  if (view.kind !== 'handout') return view;
  const pages = handoutPages(campaign.handouts.find((x) => x.key === view.handout)?.text).length;
  if (pages < 2) return view;
  const now = current(campaign.id);
  const shown =
    now?.campaign === campaign.id &&
    now.view.kind === 'handout' &&
    now.view.handout === view.handout
      ? (now.view.page ?? 0)
      : -1;
  const page = (shown + 1) % pages;
  say(
    `Записка на стол: страница ${String(page + 1)} из ${String(pages)}. «На стол» ещё раз — ${page + 1 < pages ? 'следующая' : 'снова первая'}.`,
  );
  return page ? { ...view, page } : view;
}
