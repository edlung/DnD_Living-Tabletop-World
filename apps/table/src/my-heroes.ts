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

/** The shelf's section; nothing on a device that opened no hero. */
export function myHeroesMarkup(): Html {
  const list = myHeroes();
  if (!list.length) return h``;
  return h`<section class="my-heroes" aria-label="Мои герои"><h2>Мои герои</h2>
    <ul>${list.map(
      (x) =>
        h`<li><a class="my-hero" href="#${x.link}">${icon('people')}<span><b>${x.name}</b><small>${x.book}</small></span></a>
        <button type="button" class="my-hero-drop" data-forget="${x.campaign}:${x.hero}" aria-label="Убрать из списка: ${x.name}">${icon('close')}</button></li>`,
    )}</ul></section>`;
}
