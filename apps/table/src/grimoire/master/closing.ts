import { endedHere, playedOut, roadAfter } from '../../dm/evening-close.ts';
import { levelUp } from '../../dm/evening-extras.ts';
import { evenings, journalOf } from '../../dm/journal.ts';
import { marksOf } from '../../dm/path.ts';
import { seatOf } from '../../dm/phones.ts';
import { risersLine } from '../../dm/hero-rise.ts';
import { decisionPreview } from '../../dm/postcards.ts';
import { toldStory, toldTonight } from '../../dm/told.ts';
import { h, raw, type Html } from '../../html.ts';
import type { TvView } from '../../link.ts';
import { unsaved } from '../../keep.ts';
import { canKeepByCode, myCode } from '../../remote/table-code.ts';
import { evening } from '../../words.ts';
import { ink, pageHead, seal } from '../kit.ts';
import { same } from './plate.ts';
import { lies } from './casting.ts';
import type { Desk } from './desk.ts';
import { justClosed } from './gather.ts';

/**
 * The page an evening closes on: the leaf that lies on the table, in the master's book too, one line
 * of what the book has done by itself, and where the story goes. What was done by the one seal can be
 * taken apart under a fold, as before (`dm/evening-close.ts`).
 */
export function closingCard(desk: Desk, n: number): Html | null {
  const { campaign, leaves } = desk;
  const lines = journalOf(campaign);
  const last = playedOut(campaign, n) ? endedHere(campaign, n) : null;
  const chapter = campaign.chapters.find((c) => c.number === n);
  if (!last || !chapter) return null;
  const road = roadAfter(campaign, n);
  const leafOf = (number: number): number =>
    leaves.findIndex((leaf) => leaf.kind === 'chapter' && leaf.chapter === number);
  const over = road.at === campaign.chapters.length - 1;
  const lay = (words: string, view: TvView, key: string): Html =>
    same(lies(desk), view)
      ? raw('')
      : ink({ act: 'cast', data: { view: JSON.stringify(view) } }, words, { mark: 'eye', key });
  // Where the book goes on comes first, those the table has been to after everything.
  const been = (number: number): boolean =>
    number === n || !road.routes.some((c) => c.number === number && road.available(c));
  const routes = [...road.routes].sort(
    (a, b) =>
      Number(been(a.number)) - Number(been(b.number)) ||
      Number(b === road.next) - Number(a === road.next) ||
      a.number - b.number,
  );
  const ways = road.choose
    ? h`<p><b>Куда дальше?</b></p><div class="do1">${routes.map((c) => seal({ act: 'go', data: { to: leafOf(c.number) } }, `${c.title}${been(c.number) ? ', там уже были' : c === road.next ? ', дальше по книге' : ''}`, 'candle', { big: true, key: `way-${String(c.number)}` }))}</div>`
    : road.next
      ? h`<div class="do1">${seal({ act: 'go', data: { to: leafOf(road.next.number) } }, `${evening(road.next.number)}: ${road.next.title}`, 'candle', { big: true, key: 'next' })}</div>`
      : '';
  const goOn = h`<div class="do1">${seal({ act: 'g-go-on' }, 'Повести героев в другую книгу', 'candle', { big: true, key: 'go-on' })}</div><p class="soft">Имена, уровень, кошелёк и вещи пойдут с ними. Этот стол останется как есть.</p>`;
  return h`<div class="card closing" data-k="closed-${n}">${pageHead(
    over && !road.next ? 'История рассказана' : `${evening(n)} окончен`,
    `Летопись дописана, закладка лежит здесь.${
      campaign.heroes.some((hero) => seatOf(campaign.id, hero.key) > 0)
        ? ' Игрокам на телефоны пришло «Вечер окончен».'
        : ''
    }`,
  )}
    <div class="mirror" data-own data-k="mirror-in"></div>
    <div class="how close-page">${levelUp(campaign, chapter)}${risersLine(campaign)}${ways}${over && !road.next ? goOn : ''}
      <p class="words">${over ? lay('Конец истории на стол', toldStory(campaign, lines), 'story') : ''}${lay('Итог вечера на стол', toldTonight(campaign, last), 'told')}${lay('Обложка на стол', { kind: 'cover' }, 'cover')}${justClosed(campaign) ? ink({ act: 'g-reopen' }, 'Вернуть вечер: закончили по ошибке', { mark: 'turn', key: 'reopen' }) : ''}${unsaved() ? ink({ act: 'g-save' }, 'Сохранить игру в файл', { mark: 'candle' }) : ''}</p>
      ${canKeepByCode() && !myCode() ? h`<p class="soft">Игра может лежать и на сервере сайта, под вашим кодом: он в <a class="in-line" href="#start-drawer">ящике под полкой</a>.</p>` : ''}
      ${decisionPreview(campaign, last)}
      <details data-k="apart"><summary>Поправить закладку или отметку</summary><p class="words">${ink({ act: 'ribbon' }, 'Положить ленту сюда')}${ink({ act: 'played', data: { chapter: n } }, marksOf(campaign).played.includes(n) ? 'Снять отметку «сыгран»' : 'Отметить вечер сыгранным')}</p></details></div></div>`;
}

/** An evening was closed a few hours ago: another one that begins now is worth a word. */
export function closedToday(campaign: Desk['campaign']): boolean {
  const last = evenings(journalOf(campaign)).at(-1)?.at(-1);
  return last?.kind === 'end' && Date.now() - last.at < 12 * 3_600_000;
}
/** «Закрыть вечер» on the left page: a level the heroes have earned is seen before the seal under it. */
export function toClosing(book: HTMLElement): void {
  const level = book.querySelector('.leaf.r .level-up button')?.closest('.level-up');
  (level ?? book.querySelector('.leaf.r .close-evening'))?.scrollIntoView({ block: 'start' });
}
