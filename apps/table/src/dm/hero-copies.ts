import type { Campaign, Hero } from '../data.ts';
import { h, raw, store, type Html } from '../html.ts';
import { worthGp } from '../player/purse.ts';
import { judge, type HeroCopy, type RemoteKept } from '../remote/kept.ts';
import { sendRestore } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { handAction } from './hand-ui.ts';
import { nameAction } from './hero-name-ui.ts';
import { classAction } from './hero-class-ui.ts';
import { tellTable } from './tell-table.ts';

/**
 * The book's copies of the heroes' kept states (offline Stage 1440, ADR 0088). A player's phone can
 * lose what its card keeps; the card sends its state to the table's book, and the book keeps a copy
 * on the DM's device — in `store`, so the table's state file carries it — and gives it back to a
 * card that has nothing or an older state. The newer state wins (`judge`). The hero's page says
 * what the book holds, and «Забыть копию» drops it (a new table with the same book).
 */
interface Copy {
  readonly level: number;
  readonly at: number;
  readonly state: HeroCopy;
}

const keyOf = (campaign: string, hero: string) => `herocopy:${campaign}:${hero}`;

export function copyOf(campaign: string, hero: string): Copy | null {
  return store.get<Copy | null>(keyOf(campaign, hero), null);
}

export function forgetCopy(campaign: string, hero: string): void {
  if (copyOf(campaign, hero)) store.set(keyOf(campaign, hero), null);
}

/** What the book does with a card's word: keeps the newer state, or gives its own copy back. */
export function heroCopies(campaign: Campaign): {
  readonly heroes: readonly string[];
  readonly take: (heard: RemoteKept) => void;
} {
  // The table's level and names go to the cards when the book opens, and again when a card says it
  // is there: a card's first word to the book is its kept state (offline Stage 1490, ADR 0091).
  tellTable(campaign);
  return {
    heroes: campaign.heroes.map((hero) => hero.key),
    take: (heard) => {
      tellTable(campaign);
      const mine = copyOf(campaign.id, heard.hero);
      const verdict = judge(mine, heard);
      if (verdict === 'keep' && heard.state) {
        store.set(keyOf(campaign.id, heard.hero), {
          level: heard.level,
          at: heard.at,
          state: heard.state,
        } satisfies Copy);
        repaint(campaign, heard.hero);
      } else if (verdict === 'give' && mine)
        void sendRestore(tableRoom(campaign.id), {
          v: 1,
          campaign: campaign.id,
          hero: heard.hero,
          level: mine.level,
          at: mine.at,
          state: mine.state,
        });
    },
  };
}

const when = (at: number): string =>
  new Date(at).toLocaleString('ru', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * The hero's hit points for the head of the page: as the phone's last copy has them, else the
 * sheet's maximum alone (playtest 2026-12-09, finding 25: «31 хиты» above a copy that said 16 of 31).
 */
export function hitPointsCell(campaign: Campaign, hero: Hero): Html {
  const state = copyOf(campaign.id, hero.key)?.state;
  const max = state?.max ?? hero.sheet.hitPoints.max;
  return state
    ? h`<span class="hero-hp" data-hp-of="${hero.key}"><b>${state.hp}<small> / ${max}</small></b>хиты</span>`
    : h`<span data-hp-of="${hero.key}"><b>${max}</b>хиты</span>`;
}

/** A copy came while the hero's page is open: its hit points and its line follow at once. */
function repaint(campaign: Campaign, key: string): void {
  const hero = campaign.heroes.find((x) => x.key === key);
  if (!hero || typeof document === 'undefined') return;
  for (const cell of document.querySelectorAll(`[data-hp-of="${CSS.escape(key)}"]`))
    cell.outerHTML = hitPointsCell(campaign, hero).text;
  for (const line of document.querySelectorAll(`[data-copy-of="${CSS.escape(key)}"]`))
    line.outerHTML = copyLine(campaign, hero).text;
}

/** The line on the hero's page: what the book holds for the hero's player, and since when. */
export function copyLine(campaign: Campaign, hero: Hero): Html {
  const copy = copyOf(campaign.id, hero.key);
  if (!copy) return raw('');
  const { state } = copy;
  const gold = worthGp(state);
  const parts = [
    `хиты ${String(state.hp)}${state.max ? ` из ${String(state.max)}` : ''}`,
    `уровень ${String(copy.level)}`,
    ...(gold > 0 ? [`≈ ${String(gold).replace('.', ',')} зм`] : []),
    ...(state.found?.length ? [`находок: ${String(state.found.length)}`] : []),
  ];
  return h`<div class="hero-copy" data-copy-of="${hero.key}"><p><b>Копия героя в этой книге</b> — ${parts.join(' · ')}. Телефон прислал её ${when(copy.at)}; если он потеряет героя, книга вернёт его таким.</p>
    <button type="button" class="cast is-quiet" data-act="copy-forget" data-hero="${hero.key}">Забыть копию</button></div>`;
}

/** «Забыть копию» on a hero's page; true when the press was it and the page should redraw. */
export function copyAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  // The pen beside the hero's name opens its slip; the book opens again once the name is kept.
  if (
    nameAction(campaign, act, target) ||
    classAction(campaign, act, target) ||
    handAction(campaign, act, target)
  )
    return true;
  if (act !== 'copy-forget') return false;
  forgetCopy(campaign.id, target.dataset['hero'] ?? '');
  return true;
}
