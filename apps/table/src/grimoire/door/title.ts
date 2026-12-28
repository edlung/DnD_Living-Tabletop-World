import type { Campaign } from '../../data.ts';
import { eveningOn, evenings, journalOf } from '../../dm/journal.ts';
import { booksHere, meetFaces } from '../../faces.ts';
import { activeId, addGroup, bookOf, groupOf, groupsOf, inGroup } from '../../groups.ts';
import { givenName } from '../../hero-names.ts';
import { h, must, type Html, store } from '../../html.ts';
import { openTvWindow } from '../../link.ts';
import { nativeApp } from '../../native.ts';
import { openBook, removeBook, type ShelfBook } from '../../packs/library.ts';
import { plural } from '../../words.ts';
import { halfKept, keepable, keepBook, keptHere } from '../keep.ts';
import { arched, face, ink, ornament, seal, sign } from '../kit.ts';
import { cloths, faceOf } from '../dress.ts';
import { coverOf, lookOf } from '../look.ts';
import { boundaries, lengthOfStory } from '../master/about.ts';
import { keepTab } from '../master/desk.ts';
import { marksOf } from '../../dm/path.ts';
import { goingFrom, setGoing } from '../master/past.ts';
import { MOST_AT_TABLE, ownAsHero, ownHeroes } from '../../own-heroes.ts';
import { ownBook } from '../../story/keep.ts';
import { giveFile } from '../pen/binding.ts';
import { letters, pictures, signs } from '../ready.ts';
import { pageSound } from '../sounds.ts';
import { cx, keepOpen, markMore, patch, watchScroll } from '../view.ts';
import { suits } from './choose.ts';
import { bindGroups, groupsPart } from './groups.ts';
import { fit, tome } from './shelf.ts';

/**
 * The title page of a grimoire taken from the shelf: what it is, whom to be tonight, for which
 * group of players it lies open, and whether it opens without the internet.
 */
const heldOf = (id: string) => evenings(journalOf({ id }));
/** When the book was last opened by a master, an evening or not. */
export const readAt = (book: string): number =>
  Math.max(
    0,
    ...groupsOf(book).map((group) =>
      store.get<number>(`meta:read:${group.n ? `${book}.${String(group.n)}` : book}`, 0),
    ),
  );
/** When a table last sat over this book, of any of its groups; 0 before the first evening. */
export const startedAt = (book: string): number =>
  Math.max(
    0,
    ...groupsOf(book).map(
      (group) =>
        heldOf(group.n ? `${book}.${String(group.n)}` : book)
          .at(-1)
          ?.at(-1)?.at ?? 0,
    ),
  );

/** LTW Player opens only players' sheets (offline Stage 1280). */
const playerOnly = (): boolean => nativeApp() === 'player';

const OF = ['', 'одного', 'двух', 'трёх', 'четырёх', 'пяти', 'шести', 'семи', 'восьми'];
/** For how many: a book for one player has no table of two, the second is the master's companion. */
function forWhom(sizes: readonly number[], solo: boolean): string {
  if (!sizes.length) return '';
  const tables = sizes.filter((n) => n > 2);
  const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
  // Whoever the book has no hero for sits down with one of their own (ADR 0122).
  const more =
    tables.length && most < MOST_AT_TABLE
      ? `, а со своими героями до ${String(MOST_AT_TABLE)}`
      : '';
  if (solo)
    return `, для одного${tables.length ? ` или ${tables.map((n) => OF[n] ?? String(n)).join(', ')} игроков` : ' игрока'}${more}`;
  return `, игроков ${least === most ? String(least) : `${String(least)}–${String(most)}`}${more}`;
}

const told = (count: number): string =>
  `${String(count)} ${plural(count, 'вечер', 'вечера', 'вечеров')}`;

interface Title {
  /** Whether it opens here without a network; null while it is not known. */
  kept: boolean | null;
  /** How much of it was kept so far, 0 to 1. */
  share: number | null;
  said: string;
  /** To be taken off the shelf was asked for once. */
  off: boolean;
}

function keeping(book: ShelfBook, o: Title): Html {
  // What the master wrote lies nowhere else: it goes to a file before it goes off the shelf (ADR 0124).
  if (book.source === 'own')
    return h`<p class="title-keep">${sign('quill')}<span>Она живёт только в этом браузере.</span></p><p class="words">${ink({ act: 'file' }, 'Отдать другому мастеру: файл с историей', { mark: 'letter', key: 'file' })}${ink({ act: 'off' }, o.off ? 'Точно убрать навсегда?' : 'Убрать с полки')}</p>${o.said ? h`<p class="case-said" role="status">${o.said}</p>` : ''}${o.off ? h`<p class="soft" role="status">Вместе с историей уйдёт и всё, что было за её столом. Вернуть можно только из файла.</p>` : ''}`;
  if (book.source === 'device')
    return h`<p class="title-keep">${sign('camp')}<span>Книга лежит на этом устройстве и открывается без интернета.</span>${ink({ act: 'off' }, o.off ? 'Точно убрать?' : 'Убрать с полки')}</p>`;
  if (!keepable(book) || o.kept === null) return h``;
  const words = o.kept
    ? h`<span>Открывается и без интернета.</span>`
    : o.share !== null
      ? h`<span role="status">Сохраняю для игры без интернета: ${String(Math.round(o.share * 100))}%</span>`
      : navigator.onLine
        ? ink({ act: 'keep' }, 'Сохранить для игры без интернета')
        : h`<span>Без сети эта книга не откроется: она ещё не сохранена здесь.</span>`;
  return h`<p class="title-keep">${sign('camp')}${words}${o.said ? h`<small role="status">${o.said}</small>` : ''}</p>`;
}

/**
 * The table heroes come to from another book (ADR 0122): this book's, while nobody has played at it;
 * else one of its own, named as the group was.
 */
function tableFor(book: string): string {
  const now = activeId(book);
  const from = goingFrom() ?? '';
  const group = groupsOf(bookOf(from)).find((x) => x.n === groupOf(from));
  const id = heldOf(now).length ? (addGroup(book, group?.name ?? '') ?? now) : now;
  keepTab(id, 'past');
  return id;
}

export async function titlePage(book: ShelfBook): Promise<(host: HTMLElement) => () => void> {
  const campaign = await openBook(book.id);
  // Whoever a group has of its own can sit down here too (ADR 0122).
  await meetFaces(
    groupsOf(book.id).flatMap((g) => ownHeroes(inGroup(book.id, g.n)).map((own) => own.face)),
  ).catch(() => undefined);
  const look = lookOf(campaign);
  await Promise.all([
    letters(faceOf(campaign)),
    pictures([
      ...cloths(campaign),
      ...signs(),
      ...[look.piece('arch'), coverOf(book.id), book.cover?.src ?? look.cover()],
      ...campaign.heroes.map((hero) => look.face(hero.key)),
    ]),
  ]);
  return (host) => mountTitle(host, book, campaign);
}

function mountTitle(host: HTMLElement, book: ShelfBook, campaign: Campaign): () => void {
  const look = lookOf(campaign);
  const o: Title = { kept: null, share: null, said: '', off: false };
  host.innerHTML =
    h`<div class="door is-open"><a class="back ink" href="#start">${sign('turn')}<span>К полке</span></a>
    <article class="title-spread">
      <div class="end-paper"><div class="plate-of">${arched(look, book.cover?.src ?? look.cover())}</div></div>
      <div class="title-leaf scroll" tabindex="0" aria-label="Титульный лист"></div>
      <div class="cover-turning" aria-hidden="true">${tome(book)}</div>
    </article></div>`.text;
  const leaf = must<HTMLElement>(host, '.title-leaf');
  let alive = true;
  const page = (): Html => {
    const id = activeId(book.id);
    const held = heldOf(id);
    const last = [...(held.at(-1) ?? [])].reverse().find((line) => line.chapter)?.chapter;
    const stopped = campaign.chapters.find((c) => c.number === last)?.title;
    const heroes = [
      ...campaign.heroes,
      ...ownHeroes(id).map((own) => ownAsHero({ ...campaign, id }, own)),
    ];
    const sizes = book.sizes ?? [];
    const on = eveningOn(journalOf({ id }));
    // The last evening was closed: the story is told, and its heroes may go on.
    const over =
      !on && marksOf({ ...campaign, id }).played.includes(campaign.chapters.at(-1)?.number ?? 0);
    const from = goingFrom();
    const led =
      from && bookOf(from) !== book.id ? booksHere().find((x) => x.id === bookOf(from)) : undefined;
    return h`<header><p class="light">${book.source === 'own' ? 'Ваша история' : [book.genre, book.audience].filter(Boolean).join(', ')}</p><h1>${book.title}</h1>${campaign.world.worldName ? h`<p class="soft">${campaign.world.worldName}</p>` : ''}</header>
      ${ornament('line')}
      ${book.intent ? h`<p class="pitch">${book.intent}</p>` : ''}
      <p class="soft">${lengthOfStory(campaign) || told(campaign.chapters.length)}${forWhom(sizes, campaign.solo === true)}.${stopped ? (on ? ` Идёт вечер «${stopped}».` : ` Сыграно: ${told(held.length)}, ${over ? 'история рассказана' : `остановились на вечере «${stopped}»`}.`) : ''}</p>
      ${led ? h`<div class="ways">${seal({ act: 'lead' }, 'Повести сюда героев', 'candle', { big: true, key: 'lead' })}</div><p class="soft">Герои книги «${led.title}»${held.length ? '. Здесь уже играют, поэтому для них откроется новый стол этой книги' : ''}.</p>` : playerOnly() ? '' : h`<div class="ways">${seal({ act: 'dm' }, last ? 'Открыть на закладке' : book.source === 'own' ? 'Открыть книгу' : 'Вести вечер', 'candle', { big: true, key: 'dm' })}${seal({ act: 'tv' }, 'Стол на телевизор', 'eye', { big: true, key: 'tv' })}</div>${on ? '' : h`<p class="words">${ink({ act: 'read' }, 'Почитать самому', { mark: 'quill', key: 'read' })}</p>`}${over ? h`<p class="words">${ink({ act: 'go-on' }, 'Повести героев в другую книгу', { mark: 'party' })}</p>` : ''}`}
      ${playerOnly() || held.length ? '' : suits(book)}
      <section data-k="who"><h2>Сесть за героя</h2>
      <ul class="${cx('who-sits', heroes.length > 5 && 'is-many')}" style="--n:${heroes.length}">${heroes.map((hero) => h`<li data-k="${hero.key}"><a href="#player-${id}-${hero.key}">${face(look.face(hero.key) ?? hero.img?.thumb ?? null)}<b>${givenName(id, hero.key) ?? hero.name}</b></a></li>`)}</ul></section>
      ${boundaries(campaign).text ? h`<details class="title-about" data-k="limits"><summary>Чего в ней не будет</summary><div class="how">${boundaries(campaign)}</div></details>` : ''}
      ${playerOnly() ? '' : groupsPart(book)}
      ${keeping(book, o)}`;
  };
  const draw = () => {
    if (!alive) return;
    patch(leaf, page());
    markMore(host);
  };
  const keep = async () => {
    o.share = 0;
    o.said = '';
    draw();
    const done = await keepBook(book, (share) => {
      o.share = share;
      draw();
    });
    o.share = null;
    o.kept = done;
    if (!done) o.said = 'Не сохранилась целиком: нужна сеть.';
    draw();
  };
  const onClick = (event: MouseEvent) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-act]')?.dataset['act'];
    if (act === 'go-on') {
      setGoing(activeId(book.id));
      location.hash = 'start';
    }
    if (act === 'lead') location.hash = `dm-${tableFor(book.id)}`;
    if (act === 'read') keepTab(activeId(book.id), 'story');
    if (act === 'dm' || act === 'read') location.hash = `dm-${activeId(book.id)}`;
    if (act === 'tv') void openTvWindow(activeId(book.id));
    if (act === 'keep') void keep();
    if (act === 'file') {
      const own = ownBook(book.id);
      if (!own) return;
      // The browser says nothing of a file it has put away: the page does.
      o.said = `Сохранено: «${giveFile(own)}» лежит в загрузках. Друг ставит его на свою полку: «Своя история», «Есть файл от другого мастера».`;
      draw();
    }
    if (act === 'off') {
      if (o.off)
        void removeBook(book.id).then(() => {
          location.hash = 'start';
        });
      o.off = true;
      draw();
    }
  };
  host.addEventListener('click', onClick);
  const offGroups = bindGroups(host, book, draw);
  keepOpen(host);
  watchScroll(host);
  draw();
  fit(host);
  leaf.focus({ preventScroll: true });
  pageSound();
  void keptHere(book).then((kept) => {
    o.kept = kept;
    draw();
    // A download the last visit did not finish goes on by itself.
    if (!kept && navigator.onLine)
      void halfKept(book).then((half) => {
        if (half && alive) void keep();
      });
  });
  return () => {
    alive = false;
    offGroups();
    host.removeEventListener('click', onClick);
    host.innerHTML = '';
  };
}
