import { bookOf, groupOf, groupsOf, groupName } from './groups.ts';
import { store } from './html.ts';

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
