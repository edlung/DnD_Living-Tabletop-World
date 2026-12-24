import type { Campaign, Hero } from '../data.ts';
import { h, paragraphs, raw, store, type Html } from '../html.ts';
import { worthGp } from '../player/purse.ts';
import { judge, type RemoteKept } from '../remote/kept.ts';
import { sendRestore } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { giveName, givenName } from '../hero-names.ts';
import { bookName } from '../party.ts';
import { SPELLS } from '../player/spells.ts';
import { drawAnew } from '../redraw.ts';
import { figureName } from '../short-names.ts';
import { sayInFight } from './fight-store.ts';
import { handAction } from './hand-ui.ts';
import { nameAction } from './hero-name-ui.ts';
import { classAction } from './hero-class-ui.ts';
import { copyKey, copyOf, hitPointsCell, type Copy } from './hero-health.ts';
import { riseAction, tellRises } from './hero-rise.ts';
import { mergeRises, sameRises } from '../rises.ts';
import { plural } from '../words.ts';
import { tellTable } from './tell-table.ts';

/**
 * The book's copies of the heroes' kept states (offline Stage 1440, ADR 0088). A player's phone can
 * lose what its card keeps; the card sends its state to the table's book, and the book keeps a copy
 * on the DM's device — in `store`, so the table's state file carries it — and gives it back to a
 * card that has nothing or an older state. The newer state wins (`judge`). The hero's page says
 * what the book holds, and «Забыть копию» drops it (a new table with the same book).
 */
export function forgetCopy(campaign: string, hero: string): void {
  if (copyOf(campaign, hero)) store.set(copyKey(campaign, hero), null);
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
      let grew = false;
      if (verdict === 'keep' && heard.state) {
        // Of two words about one level's choice the newer holds, whoever wrote it (ADR 0123).
        const rises = mergeRises(mine?.state.rises, heard.state.rises);
        store.set(copyKey(campaign.id, heard.hero), {
          level: heard.level,
          at: heard.at,
          state: { ...heard.state, ...(rises.length ? { rises } : {}) },
        } satisfies Copy);
        grew = !sameRises(mine?.state.rises, rises);
        castHeard(campaign, heard.hero, mine?.state.cast?.at, heard.state.cast);
        repaint(campaign, heard.hero);
        takeName(campaign, heard.hero, heard.state.called);
      } else if (verdict === 'give' && mine)
        void sendRestore(tableRoom(campaign.id), {
          v: 1,
          campaign: campaign.id,
          hero: heard.hero,
          level: mine.level,
          at: mine.at,
          state: mine.state,
        });
      if (
        heard.state &&
        !sameRises(heard.state.rises, copyOf(campaign.id, heard.hero)?.state.rises)
      )
        tellRises(campaign, heard.hero);
      if (grew) drawAnew();
    },
  };
}

/** A spell cast on the phone: the fight says it, on the TV too; the damage is thrown after it. */
function castHeard(
  campaign: Campaign,
  key: string,
  before: number | undefined,
  cast: { readonly id: string; readonly at: number } | undefined,
): void {
  const spell = SPELLS[cast?.id ?? ''];
  if (!cast || !spell || cast.at === before || Date.now() - cast.at > 120_000) return;
  if (sayInFight(campaign, key, (name) => `${figureName(name)} творит «${spell.name}»`))
    document.querySelector('.grimoire')?.dispatchEvent(new Event('ltw-redraw'));
}

/** The name a player gave the own hero: the book's from now on, told to every phone and the TV. */
function takeName(campaign: Campaign, hero: string, called: string | undefined): void {
  if (called === undefined) return;
  const own = bookName(campaign, hero);
  if (called === (givenName(campaign.id, hero) ?? own)) return;
  giveName(campaign.id, hero, called, own);
  drawAnew();
}

const when = (at: number): string =>
  new Date(at).toLocaleString('ru', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/** A copy came while the hero's page is open: its hit points and its line follow at once. */
function repaint(campaign: Campaign, key: string): void {
  const hero = campaign.heroes.find((x) => x.key === key);
  if (!hero || typeof document === 'undefined') return;
  for (const cell of document.querySelectorAll(`[data-hp-of="${CSS.escape(key)}"]`))
    cell.outerHTML = hitPointsCell(campaign, hero).text;
  for (const words of document.querySelectorAll(`[data-who-of="${CSS.escape(key)}"]`))
    words.outerHTML = whoLine(campaign, hero).text;
  for (const line of document.querySelectorAll(`[data-copy-of="${CSS.escape(key)}"]`))
    line.outerHTML = copyLine(campaign, hero).text;
}

/** The line on the hero's page: what the book holds for the hero's player, and since when. */
export function copyLine(campaign: Campaign, hero: Hero): Html {
  const copy = copyOf(campaign.id, hero.key);
  if (!copy || copy.by === 'book') return raw('');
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

/** Who a hero is: the book's words, or the player's own, which may change while the page is open. */
export function whoLine(campaign: Campaign, hero: Hero): Html {
  const text = hero.own ? copyOf(campaign.id, hero.key)?.state.about : hero.description;
  return h`<div data-who-of="${hero.key}">${paragraphs(text)}</div>`;
}

/** What a hero of the table's own brought from another story, for the master to know of (ADR 0122). */
export function broughtAlong(campaign: Campaign, hero: Hero): Html {
  const came = hero.own?.came;
  const lasting = copyOf(campaign.id, hero.key)?.state.lasting ?? [];
  if (!came && !lasting.length) return raw('');
  return h`<div class="brought">${came ? h`<p><b>За плечами.</b> «${came.title}», ${came.evenings} ${plural(came.evenings, 'вечер', 'вечера', 'вечеров')}.</p>` : ''}${lasting.map((one) => h`<p><b>${one.title}.</b> ${one.text}${one.spent ? h` <em>Уже было в этой истории.</em>` : ''}</p>`)}</div>`;
}

/** «Забыть копию» on a hero's page; true when the press was it and the page should redraw. */
export function copyAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  // The pen beside the hero's name opens its slip; the book opens again once the name is kept.
  if (
    nameAction(campaign, act, target) ||
    classAction(campaign, act, target) ||
    riseAction(campaign, act, target) ||
    handAction(campaign, act, target)
  )
    return true;
  if (act !== 'copy-forget') return false;
  forgetCopy(campaign.id, target.dataset['hero'] ?? '');
  return true;
}
