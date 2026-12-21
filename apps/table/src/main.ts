import './styles/fonts.css';
import './styles/base.css';
import './styles/start.css';
import './styles/book.css';
import './styles/pages.css';
import './styles/reference.css';
import './styles/tray.css';
import './styles/tv.css';
import './styles/board.css';
import './styles/player.css';
import './styles/skills.css';
import './styles/picker.css';
import './styles/throw.css';
import './styles/party.css';
import './styles/library.css';
import './styles/fight-sheet.css';
import './styles/fight-slip.css';
import './styles/fight-target.css';
import './styles/fight-steps.css';
import './styles/death.css';
import './styles/comfort.css';
import './styles/belongings.css';
import './styles/find.css';
import './styles/journal.css';
import './styles/room.css';
import './styles/path.css';
import './styles/print.css';
import './styles/print-path.css';
import './styles/spells.css';
import './styles/evening-extras.css';
import './styles/keeping.css';
import './styles/turn.css';
import './styles/card-head.css';
import './styles/hand.css';
import './styles/groups.css';
import './styles/told.css';
import './styles/evening-close.css';
import './styles/check.css';
import './styles/script.css';
import './styles/growth.css';
import './styles/growth-book.css';
import './styles/frame.css';
import './styles/table-actions.css';
import './styles/more-below.css';
import './styles/tv-sofa.css';

import { allowSound } from './sound.ts';
import { mountBook } from './dm/book.ts';
import { mountPrint } from './print/print.ts';
import { h, must } from './html.ts';
import { BookAway, bookIds, listBooks, openBook, type ShelfBook } from './packs/library.ts';
import { keepOpened } from './packs/keep-books.ts';
import { mountPicker, mountPlayer } from './player/card.ts';
import { decodeHeroCode, HeroCodeError, heroFromCode } from './player/hero-code.ts';
import { enterGroup, groupName, groupOpen, inGroup } from './groups.ts';
import { atTable, chosenLevel } from './party.ts';
import { mountShelf } from './shelf.ts';
import { mountTv } from './tv/screen.ts';
import { keepOffline, onUpdated } from './offline.ts';
import { askToKeep } from './keep.ts';
import { joinRoom, splitRoom } from './remote/room.ts';
import { giveName, nameFromLink } from './hero-names.ts';
import { rememberHero } from './my-heroes.ts';
import { fromFar } from './link.ts';
import { listenScreen } from './remote/relay.ts';
import { note, startDiary } from './diary/diary.ts';
import { placeWords } from './diary/log.ts';
import { mountCheck } from './check/page.ts';
import { buildFromLink, classed, classOnDevice, withClass } from './hero-class.ts';

/**
 * The local client (offline Stages 1210-1260, docs/OFFLINE_TABLE_PLAN.md): the shelf, then the
 * DM's book, the TV and the player's screen of a book, chosen by a plain hash (#dm-<book>,
 * #tv-<book>, #player-<book>[-<hero>]), and its pages to print (#print-<book>, Stage 1430). Nothing
 * here talks to a server.
 */
const app = must<HTMLElement>(document, '#app');
let leave: (() => void) | null = null;

async function route(
  fragment: string,
): Promise<{ screen: string; campaign: string | null; rest: string; book?: ShelfBook }> {
  const hash = decodeURIComponent(fragment.replace(/^#/, ''));
  // Longest first: one book's id may begin another's.
  const books = (await listBooks()).sort((a, b) => b.id.length - a.id.length);
  for (const screen of ['dm', 'tv', 'player', 'print']) {
    for (const book of books) {
      const id = book.id;
      const prefix = `${screen}-${id}`;
      if (!hash.startsWith(prefix)) continue;
      // `.<n>` after the book: one of its groups of players (offline Stage 1600, ADR 0098).
      const after = /^(?:\.([1-9]\d?))?(?:-(.*))?$/s.exec(hash.slice(prefix.length));
      if (after)
        return { screen, campaign: inGroup(id, Number(after[1] ?? 0)), rest: after[2] ?? '', book };
    }
  }
  return { screen: 'start', campaign: null, rest: '' };
}

/** The player's card from a hero's code, in the phone's copy of the book when it has one. */
async function openHeroCode(text: string, room: string | null): Promise<() => void> {
  try {
    // `<code>.<level>` when the table has levelled up since the code was printed (offline Stage 1310).
    // After the level, the name the table gave the hero (offline Stage 1490).
    // Last, the book's group of players this code was shown for (offline Stage 1600).
    // Last, the class the table chose (offline Stage 1680).
    const [sheetCode = '', levelText, nameText, groupText, buildText] = text.split('.');
    const code = await decodeHeroCode(sheetCode);
    const book = (await bookIds()).includes(code.book.id) ? await openBook(code.book.id) : null;
    const read = heroFromCode(code, book);
    // What the book told this phone (offline Stage 1730) before what the code was shown with.
    const told = classOnDevice(read.campaign.id, read.hero.key);
    const chosen = told ?? buildFromLink(buildText);
    const hero = chosen?.build
      ? withClass(read.campaign, read.hero, chosen.build, chosen.magic ?? true)
      : read.hero;
    const group = /^[1-9]\d?$/.test(groupText ?? '') ? Number(groupText) : 0;
    const campaign = group
      ? { ...read.campaign, id: inGroup(read.campaign.id, group) }
      : read.campaign;
    if (room) joinRoom(campaign.id, room);
    const named = nameFromLink(nameText);
    if (named) giveName(campaign.id, hero.key, named, hero.name);
    document.title = `${named ?? hero.name} · ${campaign.title}`;
    rememberHero({
      campaign: campaign.id,
      hero: hero.key,
      name: named ?? hero.name,
      book: campaign.title,
      link: location.hash.slice(1),
    });
    return mountPlayer(app, campaign, hero, Number(levelText ?? 0) || 0);
  } catch (error) {
    const reason = error instanceof HeroCodeError ? error.message : 'Код героя не открылся.';
    app.innerHTML =
      h`<div class="loading is-error"><p>${reason}</p><p><a href="#start">К книгам на этом устройстве</a></p></div>`.text;
    return () => undefined;
  }
}

/**
 * A book that did not open (offline Stage 1440): said in words with the way back, never a screen
 * that waits for ever. Without a network a book the device did not keep cannot open.
 */
function bookFailed(error: unknown, screen: string): void {
  const away = error instanceof BookAway;
  const why = away
    ? 'Сейчас нет сети, а эта книга не сохранена на этом устройстве.'
    : 'Что-то пошло не так. Обновите страницу; если не помогло — вернитесь на полку.';
  const how = !away
    ? ''
    : screen === 'player'
      ? 'Попросите у мастера QR-код героя: карточка по коду открывается и без книги.'
      : 'Когда будет интернет, нажмите у книги на полке «Сохранить для игры без сети» — после этого она открывается без сети.';
  app.innerHTML =
    h`<div class="loading is-error" role="alert"><p><b>Книга не открылась.</b></p><p>${why}</p>${how ? h`<p>${how}</p>` : ''}<p><a href="#start">К полке</a></p></div>`.text;
}

/** A page opened, in the evening's diary (offline Stage 1660): where, and how long it took. */
async function render(): Promise<void> {
  const began = performance.now();
  const where = placeWords(location.hash);
  await show();
  note(
    'open',
    `${where} · ${document.body.dataset['screen'] ?? 'start'} · ${String(Math.round(performance.now() - began))} мс`,
  );
}

async function show(): Promise<void> {
  leave?.();
  leave = null;
  // LTW DM's TV window loads `/display` until the DM opens a book (offline Stage 1230): a quiet
  // screen, never the shelf.
  if (location.pathname.endsWith('/display')) {
    document.body.dataset['screen'] = 'tv';
    app.innerHTML =
      '<div class="tv-idle"><span>Living Tabletop World</span><b>Стол без сети</b></div>';
    return;
  }
  // A hero's QR code (offline Stage 1260): the whole sheet in the address, no book needed.
  // `~<room>` after the fragment: the table's room on the relay (ADR 0077).
  const address = location.hash;
  const { fragment, room } = splitRoom(address);
  // «Проверка устройства» (offline Stage 1670): what this browser can do for the table.
  if (fragment === '#check') {
    document.body.dataset['screen'] = 'check';
    leave = mountCheck(app);
    window.scrollTo(0, 0);
    return;
  }
  if (fragment.startsWith('#hero-')) {
    document.body.dataset['screen'] = 'player';
    leave = await openHeroCode(fragment.slice('#hero-'.length), room);
    return;
  }
  const { screen, campaign: id, rest, book } = await route(fragment);
  if (location.hash !== address) return;
  document.body.dataset['screen'] = screen;
  if (screen === 'start' || !id) {
    leave = await mountShelf(app);
    return;
  }
  // The DM's book opened for a group of players: the shelf opens it next (offline Stage 1600).
  if (screen === 'dm') enterGroup(id);
  app.innerHTML = '<div class="loading">Открываем книгу…</div>';
  let campaign;
  try {
    campaign = await openBook(id);
  } catch (error) {
    bookFailed(error, screen);
    return;
  }
  if (location.hash !== address) return;
  const group = screen === 'dm' ? groupOpen(id) : null;
  document.title = `${campaign.title}${group ? ` (${groupName(group)})` : ''} · ${screen === 'dm' ? 'книга мастера' : screen === 'tv' ? 'телевизор' : 'игрок'}`;
  if (screen === 'dm') {
    // Opened with a network: kept for the evening without one.
    if (book?.source === 'app') keepOpened(book.id, book.version);
    leave = mountBook(app, atTable(campaign));
  } else if (screen === 'print') {
    leave = mountPrint(app, atTable(campaign));
  } else if (screen === 'tv') {
    const tv = mountTv(app, campaign.id, { embedded: false });
    // On another device than the DM's (offline Stage 1500): the book's screen comes over the relay.
    const stopFar = room
      ? listenScreen(room, campaign.id, {
          state: (state) => {
            fromFar({ state });
          },
          roll: (roll) => {
            fromFar({ roll });
          },
        })
      : () => undefined;
    leave = () => {
      stopFar();
      tv.destroy();
    };
  } else {
    const found = campaign.heroes.find((x) => x.key === rest);
    // The class the DM chose on this device (offline Stage 1680).
    const hero = found ? classed(campaign, found) : undefined;
    if (room) joinRoom(campaign.id, room);
    if (hero)
      rememberHero({
        campaign: campaign.id,
        hero: hero.key,
        name: hero.name,
        book: campaign.title,
        link: location.hash.slice(1),
      });
    leave = hero
      ? mountPlayer(app, campaign, hero, chosenLevel(campaign))
      : mountPicker(app, campaign);
  }
  window.scrollTo(0, 0);
}

startDiary();
onUpdated(() => {
  note('updated', 'стол обновился, пока страница была открыта');
});
allowSound();
keepOffline();
void askToKeep();
window.addEventListener('hashchange', () => {
  void render();
});
void render();
