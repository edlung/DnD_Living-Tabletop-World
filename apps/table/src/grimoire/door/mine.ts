import { bookOf } from '../../groups.ts';
import { h, raw, type Html } from '../../html.ts';
import { myHeroes, shelfGroup, type MyHero } from '../../my-heroes.ts';
import { canScan } from '../../native.ts';
import { openBook, type ShelfBook } from '../../packs/library.ts';
import { withOwn } from '../../own-code.ts';
import { faceOf } from '../dress.ts';
import { arched, ink, seal } from '../kit.ts';
import { lookOf, type Look } from '../look.ts';
import { storyOnPhone, storyTold } from '../../story/seat.ts';
import { tome } from './shelf.ts';

/**
 * A player who comes back: the hero of the last evening waits on the first board, in the portrait's
 * own frame, before any book. A phone that opened a hero once never needs the master's code again.
 */
export interface Mine {
  /** The newest hero's look, once the book was opened for it. */
  look: Look | null;
  /** The hero to be taken off the list was asked for once. */
  drop: string | null;
}
const keyOf = (x: MyHero): string => `${x.campaign}:${x.hero}`;

/** Two groups of one book may hold the same hero: then the group is named too. */
function under(x: MyHero, all: readonly MyHero[]): string {
  const twin = all.some(
    (y) => y !== x && y.hero === x.hero && bookOf(y.campaign) === bookOf(x.campaign),
  );
  return twin ? `${x.book}, ${shelfGroup(x.campaign)}` : x.book;
}

/** The other heroes of this device, each with the way back and the way off the list. */
export function heroesHere(o: Mine, from = 0): Html {
  const all = myHeroes();
  const list = all.slice(from);
  if (!list.length) return raw('');
  return h`<details class="mine-more" data-k="mine"><summary>${from ? 'Другие мои герои' : 'Мои герои'}: ${list.length}</summary><ul>${list.map(
    (x) =>
      h`<li data-k="${keyOf(x)}"><a class="ink" href="#${x.link}"><span>${x.name}</span></a><small>${under(x, all)}</small>${ink({ act: 'forget', data: { key: keyOf(x) } }, o.drop === keyOf(x) ? 'Точно убрать?' : 'Убрать')}</li>`,
  )}</ul></details>`;
}

export function myHero(books: readonly ShelfBook[], o: Mine): Html {
  const all = myHeroes();
  const [mine] = all;
  if (!mine) return raw('');
  const book = books.find((x) => x.id === bookOf(mine.campaign));
  const face = o.look?.portrait(mine.hero) ?? null;
  return h`<section class="lying is-mine" data-k="mine-${keyOf(mine)}"><a class="lying-book" href="#${mine.link}" aria-label="Открыть лист: ${mine.name}">${o.look && face ? arched(o.look, face) : book ? tome(book) : ''}</a><div><p class="light">Ваш герой</p><h2 style="${book ? h`font-family:${raw(faceOf(book).replaceAll('"', "'"))}` : ''}">${mine.name}</h2><p>${under(mine, all)}</p>
    <div class="do1">${seal({ act: 'hero', data: { link: mine.link } }, 'Открыть лист героя', 'candle', { big: true, key: 'hero' })}</div><p class="words">${canScan() ? ink({ act: 'scan' }, 'Код другого героя', { mark: 'eye', key: 'scan' }) : ''}${ink({ act: 'forget', data: { key: keyOf(mine) } }, o.drop === keyOf(mine) ? 'Точно убрать?' : 'Убрать', { key: 'drop' })}</p>${heroesHere(o, 1)}</div></section>`;
}

/** The camera of LTW Player reads the code the master shows; a known hero has it beside the sheet. */
export const scanLine = (): Html =>
  canScan() && !myHeroes().length
    ? h`<section class="lying is-scan" data-k="scan"><div><p class="light">Здесь пока нет вашего героя</p><h2>Код вашего героя</h2><p>Мастер покажет его на своей книге или на телевизоре. После первого раза герой будет ждать здесь.</p><div class="do1">${seal({ act: 'scan' }, 'Навести камеру на код', 'eye', { big: true, key: 'scan' })}</div></div></section>`
    : raw('');

/** Opens the newest hero's book for the portrait; `done` hears that it can be drawn. */
export function lookForHero(o: Mine, books: readonly ShelfBook[], done: () => void): void {
  const [mine] = myHeroes();
  const id = mine ? bookOf(mine.campaign) : null;
  if (!id) return;
  // A story of the master's own is not on a player's shelf, but the phone was told whose it is (ADR 0124).
  const story = storyTold(id);
  const known = books.some((x) => x.id === id);
  if (!known && !story) return;
  void (known || !story ? openBook(id) : storyOnPhone(story, openBook))
    // A hero of the table's own is not among the book's: the phone was told of them.
    .then((campaign) => withOwn({ ...campaign, id: mine?.campaign ?? campaign.id }))
    .then((campaign) => {
      o.look = lookOf(campaign);
      done();
    })
    .catch(() => undefined);
}
