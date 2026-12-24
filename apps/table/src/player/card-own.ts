import { BUILDS } from '../builds/builds.ts';
import type { Hero } from '../data.ts';
import { h, must, raw, type Html } from '../html.ts';
import { faceName } from '../faces.ts';
import { hearOwn, readToldOwn } from '../own-code.ts';
import { ABOUT_MAX } from '../remote/kept.ts';
import { CLASSES } from '../words.ts';
import { sayNext } from './card-keep.ts';
import { drawAnew } from '../redraw.ts';
import type { Kept, Lasting } from './hero-state.ts';

/**
 * What the phone knows of the table's own heroes (ADR 0122): the book's word of who they are, this one
 * and the companions; the words the player has for a hero the book does not know; and what stays
 * with a hero from the stories before this one.
 */
export const OWN_WORD = 'own';

/** The book's word: kept, and the sheet drawn again when it is told anything new. */
export function ownHeard(
  campaign: string,
  shown: Hero,
  body: Readonly<Record<string, unknown>>,
  stateKey: string,
): void {
  if (!Array.isArray(body['heroes'])) return;
  const heroes = readToldOwn(body['heroes']);
  if (!hearOwn(campaign, heroes)) return;
  const own = shown.own;
  const mine = heroes.find((one) => one.key === shown.key);
  if (own && !mine)
    sayNext(stateKey, 'Мастер отпустил этого героя. Спросите, за кого вы играете дальше.');
  else if (own && mine && mine.build !== own.build) {
    const trade = CLASSES[BUILDS[mine.build]?.classId ?? ''];
    sayNext(
      stateKey,
      `Мастер переписал лист героя.${trade ? ` Теперь это ${trade.toLowerCase()}.` : ''}`,
    );
  } else if (
    // The first word says what the code said: nothing to draw anew.
    own &&
    mine &&
    heroes.length === 1 &&
    mine.shield === own.shield &&
    faceName(mine.face) === faceName(own.face)
  )
    return;
  drawAnew();
}

/** «Кто вы» of a hero without a page in the book: the player's own words. */
export function aboutField(kept: Kept): Html {
  return h`<label class="own-about"><span class="sr">Кто ваш герой</span><textarea data-about maxlength="${ABOUT_MAX}" rows="3" placeholder="Откуда герой, чего хочет, чего боится">${kept.about ?? ''}</textarea></label><p class="soft">Эти слова видит и мастер.</p>`;
}

const row = (one: Lasting, i: number): Html =>
  h`<li class="${one.spent ? 'is-spent' : ''}"><b>${one.title}</b><p>${one.text}</p><button type="button" class="ink" data-p="lasting" data-i="${i}" aria-pressed="${String(one.spent === true)}"><span>${one.spent ? 'Уже было в этой истории' : 'Отметить, что было'}</span></button></li>`;

/** What stays with the hero from before; nothing for a hero whose story begins here. */
export function lastingPanel(kept: Kept): Html {
  const list = kept.lasting ?? [];
  if (!list.length) return raw('');
  return h`<section class="panel lasting" data-part="lasting"><h2>Из прошлых историй</h2><ul>${list.map(row)}</ul></section>`;
}

/** One of them used, or not after all. */
export const lastingToggled = (kept: Kept, i: number): Kept => ({
  ...kept,
  lasting: (kept.lasting ?? []).map((one, n) => {
    if (n !== i) return one;
    const { title, text } = one;
    return one.spent ? { title, text } : { title, text, spent: true };
  }),
});

export function repaintLasting(root: HTMLElement, kept: Kept): void {
  const panel = root.querySelector('[data-part="lasting"]');
  if (!panel) return;
  const at = panel.contains(document.activeElement)
    ? (document.activeElement as HTMLElement).dataset['i']
    : undefined;
  panel.outerHTML = lastingPanel(kept).text;
  if (at !== undefined) must<HTMLElement>(root, `[data-p="lasting"][data-i="${at}"]`).focus();
}
