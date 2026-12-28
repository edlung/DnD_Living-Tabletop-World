import { h, raw, type Html } from '../../html.ts';
import { current, type TvView } from '../../link.ts';
import { picture } from '../kit.ts';
import { art } from '../look.ts';
import { cx } from '../view.ts';
import type { Desk } from './desk.ts';
import { playing } from './table-at.ts';

export const same = (a: TvView | undefined, b: TvView): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** A plate glued into the book. Its seal puts the same picture into the altarpiece on the table. */
export function plate(
  desk: Desk,
  src: string | null,
  name: string,
  view: TvView | null,
  low = false,
): Html {
  if (!src) return raw('');
  const now = view !== null && same(current(desk.campaign.id)?.view, view);
  // The game has come to another place, and the table still looks at the last one.
  const lies = current(desk.campaign.id)?.view;
  const other =
    view?.kind === 'scene' && lies?.kind === 'scene' && lies.place !== view.place && playing(desk);
  return h`<figure class="${cx('plate', low && 'low', now && 'now', view?.kind === 'portrait' && 'of-person', view?.kind === 'item' && 'of-thing')}" data-k="pl-${src.slice(-60)}">${picture(src, '', '')}<figcaption>${name}</figcaption>${
    view
      ? h`<button type="button" class="toTable" data-act="cast" data-view="${JSON.stringify(view)}" aria-pressed="${String(now)}" aria-label="${now ? `${name}: лежит на столе. Убрать` : `Показать столу: ${name}`}"><img decoding="sync" src="${art('seal-eye')}" alt="" /><span>${now ? h`<small>На столе</small>Убрать` : other ? h`<small>На столе другое</small>Показать` : 'Показать'}</span></button>`
      : ''
  }</figure>`;
}
