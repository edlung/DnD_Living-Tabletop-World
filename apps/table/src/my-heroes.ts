import { bookOf, groupOf, groupsOf, groupName } from './groups.ts';
import { h, icon, store, type Html } from './html.ts';

/**
 * «Мои герои» on the shelf of a player's device (offline Stage 1590): the heroes this device
 * opened, each with the address that opens it again — the book's own (`#player-<book>-<hero>`) or
 * a hero's code with the whole sheet. A player who closed the tab comes back without the DM's QR
 * code. The newest first, at most `MAX`; a hero opened again moves to the top.
 */
export interface MyHero {
  readonly campaign: string;
  readonly hero: string;
  readonly name: string;
  readonly book: string;
  /** The address after `#`, with the table's room when it had one. */
  readonly link: string;
  readonly at: number;
}

export const MAX = 8;
const KEY = 'myheroes';
const LINK_MAX = 4000;

export const myHeroes = (): MyHero[] => store.get<MyHero[]>(KEY, []);

/** The list with a hero opened now put first. */
export function withHero(list: readonly MyHero[], opened: MyHero): MyHero[] {
  if (!opened.link || opened.link.length > LINK_MAX) return [...list];
  const rest = list.filter((x) => !(x.campaign === opened.campaign && x.hero === opened.hero));
  return [opened, ...rest].slice(0, MAX);
}

export function rememberHero(opened: Omit<MyHero, 'at'>, now: number = Date.now()): void {
  store.set(KEY, withHero(myHeroes(), { ...opened, at: now }));
}

export function forgetHero(campaign: string, hero: string): void {
  store.set(
    KEY,
    myHeroes().filter((x) => !(x.campaign === campaign && x.hero === hero)),
  );
}

export function shelfGroup(id: string): string {
  const alias = store.get<string>('groupalias:' + id, '');
  const n = groupOf(id);
  return (
    alias || groupName(groupsOf(bookOf(id)).find((g) => g.n === n) ?? { name: '', n, made: 0 })
  );
}
export function nameGroupHere(id: string): string {
  const next = window.prompt('Как назвать группу на этом устройстве?', shelfGroup(id));
  if (next !== null) store.set('groupalias:' + id, next.trim().slice(0, 40));
  return shelfGroup(id);
}
function heroLabel(x: MyHero): Html {
  const level = store.get<number>(`lastlevel:${x.campaign}:${x.hero}`, 0);
  return h`<small>${x.book} · <span data-group-label="${x.campaign}">${shelfGroup(x.campaign)}</span>${level ? ` · ур. ${level}` : ''}</small>
 <small>Открывали ${new Date(x.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</small>`;
}
/** The shelf's section; nothing on a device that opened no hero. */
export function myHeroesMarkup(): Html {
  const list = myHeroes();
  if (!list.length) return h``;
  return h`<section class="my-heroes" aria-label="Мои герои"><h2>Мои герои</h2>
    <ul>${list.map(
      (x) =>
        h`<li><a class="my-hero" href="#${x.link}">${icon('people')}<span><b>${x.name}</b>${heroLabel(x)}</span></a>
        <button type="button" class="my-hero-drop" data-alias="${x.campaign}" aria-label="Назвать группу на этом устройстве — ${shelfGroup(x.campaign)}">${icon('pen')}</button>
        <button type="button" class="my-hero-drop"  data-forget="${x.campaign}:${x.hero}" aria-label="Убрать из списка: ${x.name}">${icon('close')}</button></li>`,
    )}</ul></section>`;
}
