import type { Campaign, Hero } from '../data.ts';
import { h, icon, must, raw, store, type Html } from '../html.ts';
import { chosenLevel } from '../party.ts';
import { RISE_WORD } from '../player/card-rise.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { draftFor, pressed, riseOf, risePage, riseWords } from '../rise-page.ts';
import { grownTo } from '../risen.ts';
import { mergeRises, readRises, risesNow, risesOwed, type Rise } from '../rises.ts';
import { figureName } from '../short-names.ts';
import { ordinal } from '../words.ts';
import { copyKey, copyOf, type Copy } from './hero-health.ts';
import { seatOf } from './phones.ts';

/**
 * How the heroes grew, on the master's side (ADR 0123): who has not chosen yet, what the others
 * chose, and the same page as on the phone for a hero whose player holds none. What is chosen lies
 * in the hero's copy with everything else the book keeps of them.
 */
export const risesOf = (campaign: Pick<Campaign, 'id'>, hero: string): readonly Rise[] =>
  readRises(copyOf(campaign.id, hero)?.state.rises);

/** Tells one phone what the book has: the phone lays it with its own, the newer word on top. */
export function tellRises(campaign: Pick<Campaign, 'id'>, hero: string): void {
  const rises = copyOf(campaign.id, hero)?.state.rises;
  if (!rises?.length || !relayAvailable()) return;
  void sendTell(tableRoom(campaign.id), {
    ...{ v: 1, campaign: campaign.id, kind: RISE_WORD },
    ...{ to: hero, body: { rises } },
  });
}

/**
 * Writes a choice into the book's copy. Its time stays: hit points and coins are the phone's still.
 * A hero the book had nothing of gets a copy older than any phone's own word.
 */
function keepRise(campaign: Campaign, hero: Hero, rise: Rise): void {
  const was = copyOf(campaign.id, hero.key);
  const rises = mergeRises(was?.state.rises, [rise]);
  const level = chosenLevel(campaign);
  const { max } = grownTo(hero, level, rises).sheet.hitPoints;
  const copy: Copy = was
    ? { ...was, state: { ...was.state, rises } }
    : { level, at: 1, state: { hp: max, max, slots: [], rises }, by: 'book' };
  store.set(copyKey(campaign.id, hero.key), copy);
  tellRises(campaign, hero.key);
}

/** The heroes at the table who have a choice to make. */
const stillToRise = (campaign: Campaign): readonly Hero[] =>
  campaign.heroes.filter((hero) => risesOwed(hero.sheet, risesOf(campaign, hero.key)).length > 0);

/** One line under the list of heroes. */
export function risersLine(campaign: Campaign): Html {
  const waiting = stillToRise(campaign);
  if (!waiting.length) return raw('');
  return h`<p class="words rise-wait" data-k="rise-wait"><b>Новый уровень, ждут выбора:</b>${waiting.map((hero) => h`<button type="button" class="ink" data-k="${hero.key}" data-act="g-hero" data-key="${hero.key}"><span>${figureName(hero.name)}</span></button>`)}</p>`;
}

/** On the hero's page: what was chosen at each level, or the question. */
export function riseRows(campaign: Campaign, hero: Hero): Html {
  const rises = risesOf(campaign, hero.key);
  const mine = risesNow(hero.sheet, rises);
  const owed = risesOwed(hero.sheet, rises);
  if (!mine.length && !owed.length) return raw('');
  const button = (at: number, words: string) =>
    h`<button type="button" class="ink" data-k="rise-${at}" data-act="hero-rise" data-hero="${hero.key}" data-at="${at}" aria-label="${words}: ${at}-й уровень"><span>${words}</span></button>`;
  const phone = seatOf(campaign.id, hero.key) > 0;
  return h`<ul class="rise-list" data-k="rises-${hero.key}">${mine.map((rise) => h`<li data-k="${rise.at}"><span><b>${ordinal(rise.at)} уровень.</b> ${riseWords(rise)}.</span>${button(rise.at, 'Изменить')}</li>`)}${owed.map((at) => h`<li data-k="${at}"><span><b>${ordinal(at)} уровень.</b> ${phone ? 'Игрок ещё не выбрал: телефон спрашивает.' : 'Характеристики или черта ещё не выбраны.'}</span>${button(at, phone ? 'Выбрать за игрока' : 'Выбрать')}</li>`)}</ul>`;
}

/** «Выбрать» on a hero's page: the page of choice over the book. */
export function riseAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act !== 'hero-rise') return false;
  const hero = (campaign.roster ?? campaign.heroes).find((x) => x.key === target.dataset['hero']);
  const dm = target.closest<HTMLElement>('.dm');
  if (!hero || !dm) return false;
  dm.querySelector('.rise-editor')?.remove();
  const at = Number(target.dataset['at']);
  const rises = risesOf(campaign, hero.key);
  let draft = draftFor(hero, rises, at);
  const layer = document.createElement('div');
  layer.className = 'book-overlay note-editor rise-editor';
  layer.innerHTML =
    h`<div class="book-slip" role="dialog" aria-modal="true" aria-labelledby="rise-title">
    <header class="slip-top"><div><span class="eyebrow">${hero.name}</span><h3 id="rise-title">Герой вырос: ${ordinal(at)} уровень</h3></div>
      <button type="button" class="slip-x" data-rise="cancel" aria-label="Закрыть">${icon('close')}</button></header>
    <div class="rise-slot">${risePage(hero, rises, draft)}</div></div>`.text;
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (target.isConnected) target.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  layer.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-rise]');
    if (!button && event.target !== layer) return;
    const { rise: what = 'cancel', id = '' } = button?.dataset ?? {};
    if (what === 'cancel') {
      close();
      return;
    }
    if (what === 'keep') {
      const rise = riseOf(hero, draft, Date.now());
      if (!rise) return;
      keepRise(campaign, hero, rise);
      close();
      // The book opens again with the grown sheet, as after a name's or a class's change.
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      return;
    }
    draft = pressed(hero, rises, draft, what, id);
    const slot = must<HTMLElement>(layer, '.rise-slot');
    slot.innerHTML = risePage(hero, rises, draft).text;
    slot.querySelector<HTMLElement>(`[data-rise="${what}"][data-id="${id}"]`)?.focus();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  layer.querySelector<HTMLElement>('.rise-kinds [aria-pressed="true"]')?.focus();
  return false;
}
