import { checkWords } from '../../dm/check-line.ts';
import { eveningOn, journalOf } from '../../dm/journal.ts';
import { playedOf, togglePlayedStep } from '../../dm/played.ts';
import { h, raw, type Html } from '../../html.ts';
import { rehearsing } from '../../dm/rehearsal.ts';
import { evening } from '../../words.ts';
import { ink } from '../kit.ts';
import { leafAt, spreadOf, type Desk } from './desk.ts';
import { chapterOf, itemsOf, nextItem, pageHolding, pageOf, type Item } from './script.ts';
import { openItem } from './story.ts';
import { elsewhere, playing, tableAt, wordsKept } from './table-at.ts';

/**
 * One way forward through the evening: «Дальше» stands at the foot of the left page, always at the one
 * place, so that the hand finds it without looking (study of 2026-12-28, proposal 11). It marks the open
 * step played and leads to the next one, over the page's edge, to the next scene, to the end. The hands
 * beside it only turn leaves, and it does not look like them.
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
  // Steps that wait for the table to come to them are passed by: said, or they look lost.
  if (next >= 0)
    return {
      to: 'step',
      item: next,
      words: next === open + 1 ? 'Дальше' : `Дальше, к шагу ${String(next + 1)}`,
    };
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

/** «Если проверка удалась», «Если проверка не удалась»: the step the script keeps for what came of a throw. */
export function stepAfter(desk: Desk, good: boolean): number | null {
  const items = itemsOf(desk.campaign, leafAt(desk));
  for (let i = openItem(desk) + 1; items[i]?.optional; i += 1) {
    const when = items[i]?.step?.when ?? '';
    if (!/проверк|бросок/i.test(when)) continue;
    const lost = /не (?:уда|выш|получ)|провал|неудач/i.test(when);
    if (lost || /уда(?:лась|лось|лся)|вышл|получил|успе/i.test(when)) if (lost !== good) return i;
  }
  return null;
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

/**
 * The page a scene is opened at when nobody chose one: the game's own, else the one last read, else where
 * its marks end; the first one of a scene nobody began.
 */
export function pageToOpen(desk: Desk): number {
  const pages = spreadOf(desk, desk.ui.index);
  const at = tableAt(desk);
  const words =
    at?.index === desk.ui.index && playing(desk) ? at : wordsKept(desk, 'story', desk.ui.index);
  const page = words ? pageHolding(pages, words) : -1;
  if (page >= 0) return page;
  const items = itemsOf(desk.campaign, leafAt(desk));
  const played = playedOf(desk.campaign, items[0]?.page ?? '');
  return played.length ? pageWith(desk, nextItem(items, played)) : 0;
}

/**
 * Where a mark made by hand leads: on to the page the evening goes on from, once nothing of this one waits
 * to be played; null while the book stays where it is. A mark never leads back.
 */
export function afterMark(desk: Desk): number | null {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const played = playedOf(desk.campaign, items[0]?.page ?? '');
  const waits = (item: Item | undefined): boolean =>
    item !== undefined && item.n !== null && !item.optional && !played.includes(item.n);
  const here = spreadOf(desk, desk.ui.index)[desk.ui.sub] ?? [];
  const next = nextItem(items, played);
  if (here.some((part) => waits(items[part.i])) || !waits(items[next])) return null;
  return pageWith(desk, next) > desk.ui.sub ? next : null;
}

/** The step of the open spread that holds the words the search found: its own, else the match alone. */
export function stepSaying(desk: Desk, words: string, match: string): number | null {
  const items = itemsOf(desk.campaign, leafAt(desk));
  const plain = (text: string) => text.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
  const page = pageOf(desk.campaign, leafAt(desk));
  // The words of a scene's check lie on the card of the step that sends to it.
  const said = items.map(({ passages, step }) => {
    const { open, more } = checkWords(page, step);
    const answers = (step?.topics ?? []).flatMap(({ ask, say }) => [ask, say]);
    const own = [...passages, ...open, ...more].map((p) => p.text);
    return plain([...own, ...answers, step?.keep ?? ''].join(' '));
  });
  const at = (text: string) => (text ? said.findIndex((x) => x.includes(plain(text))) : -1);
  const whole = at(words);
  const found = whole >= 0 ? whole : at(match);
  return found >= 0 ? found : null;
}

/** Before an evening the open page can be the one it begins with: in one press, at the foot of the page. */
export function beginLine(desk: Desk): Html {
  const { campaign, ui } = desk;
  const { kind } = leafAt(desk);
  if (playing(desk) || rehearsing(campaign.id) || (kind !== 'chapter' && kind !== 'scene'))
    return raw('');
  return ink({ act: 'g-begin', data: { at: ui.index } }, 'Начать отсюда', {
    mark: 'candle',
    key: 'begin-here',
  });
}

export function onwardLine(desk: Desk): Html {
  const way = wayOn(desk);
  // The last page leads to the seal that closes the evening: it stands further down on the right.
  if (!way && leafAt(desk).kind === 'ending' && eveningOn(journalOf(desk.campaign)))
    return h`<button type="button" class="onward" data-k="onward" data-act="g-to-close"><span>Осталось закончить вечер</span></button>`;
  // The master only looks at this page: nothing of it is played by going on, unless he brings the game here.
  if (elsewhere(desk))
    return h`<button type="button" class="onward is-here" data-k="here" data-act="g-play"><span>Играть отсюда</span></button>`;
  return way
    ? h`<button type="button" class="onward" data-k="onward" data-act="g-next">${playing(desk) && way.to !== 'page' ? h`<i aria-hidden="true">✓</i>` : ''}<span>${way.words}</span></button>`
    : raw('');
}
