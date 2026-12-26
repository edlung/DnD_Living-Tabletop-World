import { checkWords } from '../../dm/check-line.ts';
import { eveningOn, journalOf } from '../../dm/journal.ts';
import { playedOf, togglePlayedStep } from '../../dm/played.ts';
import { h, raw, type Html } from '../../html.ts';
import { evening } from '../../words.ts';
import { ornament } from '../kit.ts';
import { leafAt, spreadOf, type Desk } from './desk.ts';
import { chapterOf, itemsOf, nextItem, pageOf } from './script.ts';
import { openItem } from './story.ts';

/**
 * One way forward through the evening: «Дальше» stands under the step that is open. It marks the
 * step played and leads to the next one, over the page's edge, to the next scene, to the end.
 */
export type Way =
  /** The open step goes on overleaf: nothing is played yet. */
  | { readonly to: 'page'; readonly words: string }
  | { readonly to: 'step'; readonly item: number; readonly words: string }
  | { readonly to: 'leaf'; readonly index: number; readonly words: string };

export function wayOn(desk: Desk): Way | null {
  const { campaign, leaves, ui } = desk;
  const leaf = leafAt(desk);
  const items = itemsOf(campaign, leaf);
  const open = openItem(desk);
  const played = playedOf(campaign, items[0]?.page ?? '');
  const further = spreadOf(desk, ui.index)
    .slice(ui.sub + 1)
    .some((page) => page.some((part) => part.i === open));
  if (further) return { to: 'page', words: 'Дальше на обороте' };
  const next = items.findIndex(
    (item, i) => i > open && !item.optional && (item.n === null || !played.includes(item.n)),
  );
  if (next >= 0) return { to: 'step', item: next, words: 'Дальше' };
  const after = leaves[ui.index + 1];
  // The end of an evening is closed by its own seal.
  if (!after || leaf.kind === 'ending') return null;
  const words =
    after.kind === 'ending'
      ? 'К концу вечера'
      : after.kind === 'scene'
        ? `К сцене «${pageOf(campaign, after)?.title ?? ''}»`
        : after.kind === 'chapter'
          ? `${evening(after.chapter)}: ${chapterOf(campaign, after.chapter)?.title ?? ''}`
          : null;
  return words === null ? null : { to: 'leaf', index: ui.index + 1, words };
}

/** Marks the open step played, when the script counts it. */
export function markPlayed(desk: Desk): void {
  const item = itemsOf(desk.campaign, leafAt(desk))[openItem(desk)];
  if (item && item.n !== null && !playedOf(desk.campaign, item.page).includes(item.n))
    togglePlayedStep(desk.campaign, item.page, item.n);
}

/** The page of the open spread that holds a step's beginning. */
export const pageWith = (desk: Desk, item: number): number =>
  Math.max(
    0,
    spreadOf(desk, desk.ui.index).findIndex((page) => page.some((part) => part.i === item)),
  );

/** The page that holds the first step not played; the first one of a scene nobody began. */
export function nextPage(desk: Desk): number {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const played = playedOf(desk.campaign, items[0]?.page ?? '');
  return played.length ? pageWith(desk, nextItem(items, played)) : 0;
}

/** The step of the open spread that holds the words the search found: its own, else the match alone. */
export function stepSaying(desk: Desk, words: string, match: string): number | null {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const plain = (text: string) => text.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
  const page = pageOf(desk.campaign, leafAt(desk));
  // The words of a scene's check lie on the card of the step that sends to it.
  const said = items.map(({ passages, step }) => {
    const { open, more } = checkWords(page, step);
    return plain([...passages, ...open, ...more].map((p) => p.text).join(' '));
  });
  const at = (text: string) => (text ? said.findIndex((x) => x.includes(plain(text))) : -1);
  const whole = at(words);
  const found = whole >= 0 ? whole : at(match);
  return found >= 0 ? found : null;
}

export function onwardLine(desk: Desk): Html {
  const way = wayOn(desk);
  // The last page leads to the seal that closes the evening: it stands further down on the right.
  if (!way && leafAt(desk).kind === 'ending' && eveningOn(journalOf(desk.campaign)))
    return h`<button type="button" class="onward" data-k="onward" data-act="g-to-close"><span>Осталось закончить вечер</span>${ornament('hand')}</button>`;
  return way
    ? h`<button type="button" class="onward" data-k="onward" data-act="g-next"><span>${way.words}</span>${ornament('hand')}</button>`
    : raw('');
}
