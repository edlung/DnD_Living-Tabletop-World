import './styles/base.css';
import './styles/faces.css';
import './styles/parts.css';
import './styles/tv.css';
import './styles/seats.css';
import './styles/leaf.css';
import './styles/book.css';
import './styles/story.css';
import './styles/book-narrow.css';
import './styles/page.css';
import './styles/world.css';
import './styles/plates.css';
import './styles/gather.css';
import './styles/fore.css';
import './styles/board.css';
import './styles/war.css';
import './styles/war-page.css';
import './styles/whole.css';
import './styles/sheets.css';
import './styles/guest.css';
import './styles/maker.css';
import './styles/rise.css';
import './styles/pen.css';
import '../styles/throw.css';
import './styles/slips.css';
import './styles/table-slips.css';
import './styles/dice-tray.css';
import './styles/player.css';
import './styles/player-pages.css';
import './styles/player-slips.css';
import './styles/field.css';
import './styles/paths.css';
import './styles/tome.css';
import './styles/door.css';
import './styles/cornice.css';
import './styles/title.css';
import './styles/choose.css';
import './styles/blank.css';
import './styles/drawer.css';
import './styles/dress.css';
import './styles/light.css';
import './styles/paper.css';

import { h, must } from '../html.ts';
import { fromFar } from '../link.ts';
import { BookAway, openBook } from '../packs/library.ts';
import { listenScreen } from '../remote/relay.ts';
import { splitRoom } from '../remote/room.ts';
import { failure, route } from '../routes.ts';
import { allowSound } from '../sound.ts';
import { bookOf, enterGroup, groupName, groupOf, groupsOf } from '../groups.ts';
import { atTable } from '../party.ts';
import type { Campaign } from '../data.ts';
import { cloths, faceOf, wear } from './dress.ts';
import { mountGrimoire } from './master/book.ts';
import { mountTable } from './tv/table.ts';
import { mountChoice, mountPhone } from './player/phone.ts';
import { mountDevice } from './door/device.ts';
import { openDoor } from './door/shelf.ts';
import { mountPrint } from '../print/print.ts';
import { chosenLevel } from '../party.ts';
import { classed } from '../hero-class.ts';
import { withOwn } from '../own-code.ts';
import { meetFaces } from '../faces.ts';
import { ownHeroes } from '../own-heroes.ts';
import { rememberHero } from '../my-heroes.ts';
import { askToKeep } from '../keep.ts';
import { keepOffline, onUpdated } from '../offline.ts';
import { note, startDiary } from '../diary/diary.ts';
import { placeWords } from '../diary/log.ts';
import { keepDresses, keepFaces, keepOpenedBook } from './keep.ts';
import { lookOf } from './look.ts';
import { letters, pictures, signs } from './ready.ts';
import { drawAnew, handsMeanwhile } from '../redraw.ts';
import { joinRoom } from '../remote/room.ts';
import { HeroCodeError } from '../player/hero-code.ts';
import { heroOfCode } from '../routes.ts';
import { hearSlice } from '../story/told.ts';
import { madeSoFar, readInvite, StudioError } from '../studio/link.ts';
import { troubleWords } from '../studio/words.ts';
import { mountMaker } from './player/maker.ts';

/**
 * The Master's Book: the client of the table (`docs/GRIMOIRE_PLAN.md`; the only one since step 8,
 * ADR 0120). The bookcase, then the master's book, the table on the TV or a hero's sheet, chosen by a
 * plain hash: `#dm-<book>`, `#tv-<book>`, `#player-<book>[-<hero>]`, `#hero-<code>`, `#print-<book>`,
 * `#check`. Every address, code and saved game of the client before it opens here.
 */
const app = must<HTMLElement>(document, '#app');
let leave: (() => void) | null = null;

function away(error: unknown, screen: string): void {
  const { why, how } = failure(error, screen);
  app.innerHTML =
    h`<div class="away" role="alert"><b>Книга не открылась</b><p>${why}</p>${how ? h`<p>${how}</p>` : ''}<p><a href="#start">К полке</a></p></div>`.text;
}

/** The page in the campaign's dress, until it is left. */
function dressed(campaign: Campaign, mount: () => () => void): () => void {
  const off = wear(campaign);
  const leavePage = mount();
  return () => {
    leavePage();
    off();
  };
}

/** Draws a page at once: whatever it needed was read before. What comes back takes it off again. */
type Page = () => () => void;

/** The hero from a code: the whole sheet is in the address, no book is needed. */
async function codePage(text: string, room: string | null): Promise<Page> {
  try {
    const { campaign, hero, level, name } = await heroOfCode(text, room);
    void keepFaces(campaign);
    await pictures([...cloths(campaign), lookOf(campaign).portrait(hero.key)]);
    return () => {
      document.title = `${name} · ${campaign.title}`;
      return dressed(campaign, () => mountPhone(app, campaign, hero, level));
    };
  } catch (error) {
    const reason =
      error instanceof HeroCodeError
        ? error.message
        : error instanceof BookAway
          ? 'Этому коду нужна сеть: книги нет на телефоне. Попросите у мастера код со страницы героя.'
          : 'Код героя не открылся.';
    return () => {
      app.innerHTML =
        h`<div class="away" role="alert"><b>${reason}</b><p><a href="#start">К полке</a></p></div>`.text;
      return () => undefined;
    };
  }
}

/** A hero the player makes on the own phone (ADR 0126); once the hero sits at the table, their sheet. */
async function makerPage(invitation: string): Promise<Page> {
  const invited = readInvite(invitation);
  try {
    if (!invited) throw new StudioError(404, 'address');
    const by = { pen: invited.pen };
    const made = await madeSoFar(invited.id, by);
    if (made.stand === 'seated' && made.seat)
      return () => {
        location.replace(`#${made.seat}`);
        return () => undefined;
      };
    const campaign = await openBook(made.book);
    await Promise.all([
      letters(faceOf(campaign)),
      pictures([...cloths(campaign), ...signs(), lookOf(campaign).piece('arch')]),
    ]);
    return () => {
      document.title = `Мой герой · ${campaign.title}`;
      return dressed(campaign, () => mountMaker(app, campaign, made, by));
    };
  } catch (error) {
    const why = troubleWords(error instanceof StudioError ? error.status : 0);
    return () => {
      app.innerHTML =
        h`<div class="away" role="alert"><b>Приглашение не открылось</b><p>${why}</p><p>Попросите у мастера новый код.</p><p><a href="#start">К полке</a></p></div>`.text;
      return () => undefined;
    };
  }
}

/** A screen of a book. */
async function bookPage(
  id: string,
  { screen, rest, book }: Awaited<ReturnType<typeof route>>,
  room: string | null,
): Promise<Page> {
  const opened = await openBook(id);
  // Heroes of the table's own have faces from anywhere on the shelf (ADR 0122).
  await meetFaces(ownHeroes(id).map((own) => own.face)).catch(() => undefined);
  const campaign = screen === 'player' ? await withOwn(opened) : opened;
  if (screen === 'player') void keepFaces(campaign);
  const look = lookOf(campaign);
  await Promise.all([
    letters(faceOf(campaign)),
    screen === 'tv'
      ? undefined
      : pictures([
          ...cloths(campaign),
          ...signs(),
          ...(screen === 'dm'
            ? [look.piece('corner'), look.cover(), ...campaign.heroes.map((x) => look.face(x.key))]
            : []),
          ...(screen === 'player' ? [look.piece('arch'), rest ? look.portrait(rest) : null] : []),
        ]),
  ]);
  // Two windows of two groups are told apart by their names.
  const group = groupsOf(bookOf(id)).find((x) => x.n === groupOf(id));
  const title =
    group && groupOf(id) > 0 ? `${campaign.title} · ${groupName(group)}` : campaign.title;
  return () => {
    document.title = title;
    if (screen === 'dm') {
      enterGroup(id);
      if (book) keepOpenedBook(book);
      const table = atTable(campaign);
      void keepFaces(table);
      const before = at === `dm ${id}` ? pagesBefore : null;
      return dressed(campaign, () => mountGrimoire(app, table, before));
    }
    if (screen === 'print') {
      // The sheets are the table's own (ADR 0087); here they wear the book's letters.
      enterGroup(id);
      return dressed(campaign, () => mountPrint(app, atTable(campaign)));
    }
    if (screen === 'tv') return dressed(campaign, () => tablePage(campaign.id, room));
    const found = campaign.heroes.find((x) => x.key === rest);
    // The class the master chose on this device (offline Stage 1680).
    const hero = found && !found.own ? classed(campaign, found) : found;
    if (room) joinRoom(campaign.id, room);
    if (hero) {
      document.title = `${hero.name} · ${campaign.title}`;
      rememberHero({
        campaign: campaign.id,
        hero: hero.key,
        name: hero.name,
        book: campaign.title,
        link: location.hash.slice(1),
      });
    }
    return dressed(campaign, () =>
      hero ? mountPhone(app, campaign, hero, chosenLevel(campaign)) : mountChoice(app, opened),
    );
  };
}

function tablePage(id: string, room: string | null): () => void {
  const table = mountTable(app, id);
  // On another device than the master's (ADR 0092): the book's screen comes over the relay.
  const stopFar = room
    ? listenScreen(room, id, {
        story: (story) => {
          // Told whose binding the story wears, the screen is dressed anew.
          if (hearSlice(story)) window.dispatchEvent(new HashChangeEvent('hashchange'));
        },
        state: (state) => {
          fromFar({ state });
        },
        roll: (roll) => {
          fromFar({ roll });
        },
      })
    : () => undefined;
  return () => {
    stopFar();
    table.destroy();
  };
}

/** What stands on the glass now, and the pages of the book that lay there before it. */
let at = '';
let pagesBefore: HTMLElement | null = null;
let asked = 0;

/**
 * The next page is made ready while the last one stays on the glass; then one takes the other's place
 * in a single stroke. Nobody sees an empty screen between two pages, and a page that is drawn from
 * anew (another number of players, a level, a name) changes only where it differs.
 */
async function show(): Promise<void> {
  const mine = ++asked;
  const handsBusy = handsMeanwhile();
  const address = location.hash;
  const { fragment, room } = splitRoom(address);
  let key = 'start';
  let screen = 'start';
  let page: Page;
  // Said at once to whoever listens; the pointer shows it only when it takes long (`base.css`).
  app.setAttribute('aria-busy', 'true');
  const slow = window.setTimeout(() => {
    app.classList.add('is-slow');
  }, 350);
  try {
    // LTW DM's TV window waits at `/display` until the master opens a book: a quiet screen.
    if (location.pathname.endsWith('/display')) {
      screen = 'tv';
      page = () => {
        app.innerHTML =
          '<div class="tv-idle"><b>Книга мастера</b><span>Стол появится, когда мастер откроет книгу.</span></div>';
        return () => undefined;
      };
    } else if (fragment === '#check') {
      screen = 'check';
      page = () => mountDevice(app);
    } else if (fragment.startsWith('#hero-')) {
      screen = 'player';
      page = await codePage(fragment.slice('#hero-'.length), room);
    } else if (fragment.startsWith('#make-')) {
      screen = 'player';
      page = await makerPage(fragment);
    } else {
      const to = await route(fragment);
      screen = to.screen;
      if (to.campaign) {
        key = `${screen} ${to.campaign}`;
        page = await bookPage(to.campaign, to, room).catch((error: unknown) => () => {
          away(error, to.screen);
          return () => undefined;
        });
      } else {
        await meetFaces([]);
        const door = await openDoor();
        page = () => {
          document.title = 'Книга мастера';
          return door(app);
        };
      }
    }
  } catch (error) {
    // The shelf itself could not be read: said, and never left waiting.
    page = () => {
      away(error, screen);
      return () => undefined;
    };
  } finally {
    window.clearTimeout(slow);
  }
  // Another address was asked for meanwhile, or this one once more.
  if (mine !== asked) return;
  app.removeAttribute('aria-busy');
  app.classList.remove('is-slow');
  // The same page once more, and a slip was opened on it meanwhile: it is drawn when that is closed.
  if (key === at && handsBusy()) {
    drawAnew();
    return;
  }
  pagesBefore = app.querySelector<HTMLElement>('.bk-host');
  leave?.();
  leave = null;
  document.body.dataset['screen'] = screen;
  try {
    leave = page();
    at = key;
  } catch (error) {
    at = '';
    away(error, screen);
  }
  pagesBefore = null;
}

/** A page opened, in the evening's diary (offline Stage 1660): where, and how long it took. */
async function render(): Promise<void> {
  const began = performance.now();
  const where = placeWords(location.hash);
  await show();
  note('open', `${where} · книга мастера · ${String(Math.round(performance.now() - began))} мс`);
}

// Until the first page is there the glass has the brown of old leather; a TV waits in the dark.
if (!location.hash.startsWith('#tv-')) app.classList.add('is-opening');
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
void render().then(() => {
  // The dresses of the kept books are looked over once the first screen is there.
  window.setTimeout(() => void keepDresses(), 4000);
});
