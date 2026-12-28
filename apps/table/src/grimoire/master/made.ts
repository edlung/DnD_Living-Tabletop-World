import { qr } from '../../dm/atlas.ts';
import { carryFight } from '../../dm/fight-store.ts';
import { keepBelongings } from '../../dm/veterans.ts';
import type { Campaign, Hero } from '../../data.ts';
import { meetFaces } from '../../faces.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { heroAddress } from '../../native.ts';
import { keepOwnHero, MOST_AT_TABLE, ownHeroes, ownListBefore } from '../../own-heroes.ts';
import { atTable, seatAll } from '../../party.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { tableRoom, withRoom } from '../../remote/room.ts';
import {
  codeLeft,
  enterCode,
  forgetKey,
  heroesOf,
  invite,
  inviteFragment,
  letGo,
  masterDoes,
  masterKey,
  penOf,
  sheetOf,
  StudioError,
  studioThere,
  type MadeForMaster,
} from '../../studio/link.ts';
import {
  facePicture,
  figurePicture,
  keepSheet,
  STUDIO,
  studioId,
  tryPicture,
} from '../../studio/sheets.ts';
import { isBusy, jobWords, LIMIT, tradeWords, troubleWords } from '../../studio/words.ts';
import { arched, face, hush, ink, pageHead, picture, seal, sign } from '../kit.ts';
import { seatAddress } from '../tv/cards.ts';
import { cx } from '../view.ts';
import { keepTab, openAnew, type Desk } from './desk.ts';
import type { Spread } from './leaves.ts';
import { seatRow } from './guest.ts';

/**
 * «Герой игрока» (ADR 0126): the master invites a player to make a hero, reads what came of it, takes the
 * hero in or hands them back, and seats them once the book has written their paths. The left page is
 * who was invited, the right one the hero that lies open.
 */
interface Shop {
  list: readonly MadeForMaster[] | null;
  open: string | null;
  left: { readonly left: number; readonly funded: boolean } | null;
  /** The press that waits for its answer. */
  busy: string | null;
  trouble: string;
  /** Whose place the hero takes: '' for a seat more, null until it was thought of. */
  instead: string | null;
  /** «Отпустить» was pressed once. */
  sure: boolean;
}
const shops = new Map<string, Shop>();
const shopOf = (campaign: Campaign): Shop => {
  const found = shops.get(campaign.id) ?? {
    ...{ list: null, open: null, left: null, busy: null, trouble: '' },
    ...{ instead: null, sure: false },
  };
  shops.set(campaign.id, found);
  return found;
};
/** Whether this site has a studio at all; until it is known the book says nothing of it. */
let studio = false;
/** A story of the master's own is not in the library, and the studio writes from the library's books. */
const possible = (campaign: Campaign): boolean => studio && !campaign.mine;

const openHero = (shop: Shop): MadeForMaster | undefined =>
  shop.list?.find((x) => x.id === shop.open);

/** The table's own hero made from this one, when they sit or have sat here. */
const seatedAs = (campaign: Campaign, id: string) =>
  ownHeroes(campaign.id).find((own) => studioId(own.face) === id);

function standWords(campaign: Campaign, made: MadeForMaster): string {
  switch (made.stand) {
    case 'making':
      return !made.who ? 'ждёт игрока' : made.word ? 'возвращён игроку' : 'игрок придумывает';
    case 'offered':
      return 'ждёт вашего слова';
    case 'taken':
      if (seatedAs(campaign, made.id)) return 'за столом';
      return isBusy(made) ? 'книга пишет путь' : 'готов сесть за стол';
    case 'seated':
      return seatedAs(campaign, made.id) ? 'за столом' : 'не за этим столом';
  }
}

const thumb = (made: MadeForMaster): string | null =>
  made.chosen === null
    ? null
    : ((made.stand === 'seated'
        ? facePicture(made.id).thumb
        : tryPicture(made.id, made.chosen).thumb) ?? null);

function enterPage(shop: Shop): Html {
  return h`<div class="card made" data-k="made-l">${pageHead('Герой игрока', 'Игрок придумывает героя на своём телефоне. Книга пишет ему портрет и историю, а вы решаете, когда он сядет за стол.')}
    <div class="how"><form class="made-code pen"><label class="guest-field"><span>Код мастерской</span><input data-own data-made="code" data-k="made-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="XXXX-XXXX-XXXX" /></label>
    ${ink({ act: 'g-made-enter' }, 'Открыть мастерскую', { mark: 'key', extra: 'main', off: shop.busy !== null })}</form>
    ${shop.trouble ? h`<p class="bad" role="alert">${shop.trouble}</p>` : ''}
    <p class="soft">Код даёт владелец сайта: каждый портрет стоит денег. Без кода героя можно собрать самому, с лицом из библиотеки.</p>
    <p class="words">${ink({ act: 'g-guest' }, 'Собрать героя самому', { mark: 'quill', key: 'made-guest' })}</p></div></div>`;
}

function listPage(desk: Desk, shop: Shop): Html {
  const { campaign } = desk;
  const { list, left } = shop;
  const can = left === null || (left.left > 0 && left.funded);
  return h`<div class="card made" data-k="made-l">${pageHead('Герой игрока', 'Дайте игроку код. Он сам придумает героя, а вы примете его за стол.')}
    ${shop.trouble ? h`<p class="bad" role="alert">${shop.trouble}</p>` : ''}
    ${
      list?.length
        ? h`<ul class="facesl">${[...list].sort((a, b) => Number(a.stand === 'seated') - Number(b.stand === 'seated')).map((made) => h`<li data-k="${made.id}"><button type="button" data-act="g-made-open" data-id="${made.id}" class="${cx(made.id === shop.open && 'on')}" aria-pressed="${String(made.id === shop.open)}">${thumb(made) ? face(thumb(made)) : h`<span class="face made-none">${sign('quill')}</span>`}<span><b>${made.who?.name || 'Приглашение'}</b>${standWords(campaign, made)}</span></button></li>`)}</ul>`
        : h`<p class="soft">${list ? 'Пока никого не приглашали.' : 'Книга ищет ваших героев…'}</p>`
    }
    <div class="do1">${seal({ act: 'g-made-invite' }, 'Пригласить игрока', 'letter', { big: true, off: !can || shop.busy !== null })}</div>
    <p class="soft">${!left ? '' : !left.funded ? LIMIT : left.left ? `По коду можно сделать ещё героев: ${String(left.left)}. Приглашение ничего не тратит, пока игрок не начал.` : 'Героев по этому коду больше не осталось.'}</p>
    <p class="words">${ink({ act: 'g-guest' }, 'Собрать героя самому', { mark: 'quill', key: 'made-guest' })}${ink({ act: 'g-made-forget' }, 'Убрать код с устройства', { key: 'made-forget' })}</p></div>`;
}

/** The code the player opens, while the hero is in the making. */
function invitation(campaign: Campaign, made: MadeForMaster): Html {
  const pen = penOf(made.id);
  if (!pen)
    return h`<p class="soft">Приглашение сделано на другом устройстве: код показывает оно.</p>`;
  const bare = inviteFragment(made.id, pen);
  const link = heroAddress(relayAvailable() ? withRoom(bare, tableRoom(campaign.id)) : bare);
  return h`<div class="handover"><button type="button" class="qr-open" data-act="qr-big" data-name="Приглашение игроку" aria-label="Показать приглашение крупно">${qr(link, 'QR-код приглашения')}</button><div><p><b>Отдать игроку.</b> Он наводит камеру телефона на код и придумывает героя. Телефон можно закрыть и вернуться по тому же коду.</p><p class="words"><a class="ink" href="${link}" target="_blank" rel="noopener"><span>Сделать на этом экране</span></a></p></div></div>`;
}

const shrine = (desk: Desk, made: MadeForMaster, more: Html | string = ''): Html =>
  h`<div class="shrine">${arched(desk.look, made.chosen === null ? null : tryPicture(made.id, made.chosen).src)}<div><h2>${made.who?.name || 'Герой игрока'}</h2><p>${made.who ? tradeWords(made.who.build) : ''}</p>${more}</div></div>`;

/** Handing the hero back takes nothing from what is made: unchanged, it is there again. */
const backForm = (off: boolean): Html =>
  h`<form class="pen"><label class="guest-field"><span>Или вернуть с просьбой</span><textarea data-own data-grow data-made="word" rows="1" maxlength="240" placeholder="Что поправить"></textarea></label>${ink({ act: 'g-made-back' }, 'Вернуть игроку', { mark: 'turn', off })}</form>`;

const dropLine = (shop: Shop, words: string): Html =>
  h`<p class="words">${ink({ act: 'g-made-drop' }, shop.sure ? 'Точно убрать? Вернуть будет нельзя' : words, { key: 'made-drop', off: shop.busy !== null })}</p>`;

/** What only the master reads of a hero the book has taken in. */
function otherSide(made: Pick<MadeForMaster, 'woven'>): Html {
  const { woven } = made;
  if (!woven) return raw('');
  return hush(
    h`<p><b>Связь с книгой.</b> ${woven.bond}</p><p><b>В первой сцене.</b> ${woven.arrival}</p><p><b>Начало истории героя.</b> ${woven.beginning}</p>`,
  );
}

function twoPaths(made: MadeForMaster): Html {
  const paths = sheetOf(made)?.paths ?? [];
  if (!paths.length) return raw('');
  return h`<h3>Два пути</h3><p class="soft">Это прочтёт игрок. Проверьте, нет ли тут лишнего.</p><div class="made-two">${paths.map((path) => h`<div class="made-path" data-k="${path.key}"><b>${path.title}</b><p>${path.deed}</p><p class="soft">Приём «${path.skill}». ${path.effect}</p><p class="soft">Потом: ${path.gift} ${path.echo}</p></div>`)}</div><p class="soft">Подсказки к сценам лягут на свои страницы сами, когда герой сядет за стол.</p>`;
}

function rightPage(desk: Desk, shop: Shop): Html {
  const { campaign } = desk;
  const made = openHero(shop);
  if (!made)
    return h`<div class="card made" data-k="made-r">${pageHead('Как это будет', 'Герой, которого придумал игрок, живёт в книге наравне с её героями.')}<div class="how"><p>Игрок называет имя, описывает внешность и задумку. Художник пишет портрет красками этой книги, а история связывает героя с кем-то из её людей.</p><p>Вы читаете и принимаете героя. Тогда книга раскрашивает ему фигурку и пишет два личных пути: какой поступок где сыграть и кто из людей книги его помнит. Эту сторону видите только вы.</p></div></div>`;
  const off = shop.busy !== null;
  const card = (inside: Html): Html =>
    h`<div class="card made" data-k="made-r-${made.id}">${inside}</div>`;
  const own = seatedAs(campaign, made.id);
  const told = h`<p>${made.story?.about ?? ''}</p><div class="made-story">${paragraphs(made.story?.story)}</div>`;
  // The table knows first: the studio may not have heard yet that the hero sits.
  switch (own ? 'seated' : made.stand) {
    case 'making':
      return card(
        h`${made.who?.name ? shrine(desk, made, h`<p class="soft">${standWords(campaign, made)}</p>`) : pageHead('Приглашение', 'Один код, один герой.')}<div class="how">${invitation(campaign, made)}${made.who?.look ? h`<p class="soft">${made.who.look}</p>` : ''}${dropLine(shop, 'Убрать приглашение')}</div>`,
      );
    case 'offered':
      return card(
        h`${shrine(desk, made, h`<p class="soft">Игрок отдал вам героя. Прочтите и решите.</p><div class="do1">${seal({ act: 'g-made-take' }, 'Принять', 'candle', { big: true, off })}</div>`)}<div class="how">${told}
        ${backForm(off)}${dropLine(shop, 'Отказаться от героя')}</div>`,
      );
    case 'taken':
      return card(takenPage(desk, shop, made, told, off));
    case 'seated':
      return card(
        h`${shrine(desk, made, own ? h`<p class="words">${ink({ act: 'g-hero', data: { key: own.key } }, 'К листу героя', { mark: 'party' })}${ink({ act: 'g-made-print', data: { key: own.key } }, 'К путям героя', { mark: 'steps' })}</p>` : h`<p class="soft">За этим столом его сейчас нет.</p>`)}<div class="how">${told}${otherSide(made)}${own ? '' : h`<div class="do1">${seal({ act: 'g-made-sit' }, 'Посадить за стол', 'candle', { big: true, off })}</div>`}</div>`,
      );
  }
}

function takenPage(desk: Desk, shop: Shop, made: MadeForMaster, told: Html, off: boolean): Html {
  const { campaign } = desk;
  const { figure, paths } = made.jobs;
  const waits = [
    jobWords('figure', made.figure && figure?.state !== 'busy' ? null : figure),
    jobWords('paths', made.woven && paths?.state !== 'busy' ? null : paths),
  ].filter(Boolean);
  const writing = paths?.state === 'busy';
  const room = campaign.heroes.length < MOST_AT_TABLE;
  const instead = shop.instead ?? (room ? '' : null);
  const sit = writing
    ? ''
    : h`<div class="do1">${seal({ act: 'g-made-sit' }, 'Посадить за стол', 'candle', { big: true, off })}</div>`;
  // Another painting of the figure has the same address: its number makes the page ask for it anew.
  const mini = made.figure
    ? h`<div class="made-mini" data-k="mini">${picture(`${figurePicture(made.id).src}?v=${String(made.left.figure ?? 0)}`, '', 'Фигурка героя')}</div>`
    : '';
  return h`${shrine(desk, made, h`${mini}${sit}`)}<div class="how">
    ${waits.length ? h`<div class="${cx('maker-note', isBusy(made) && 'is-busy')}" role="status">${waits.map((words) => h`<p>${words}</p>`)}${writing ? h`<p class="soft">Листайте книгу дальше, она скажет, когда всё готово.</p>` : ''}</div>` : ''}
    ${!writing && !made.woven ? h`<p>Без своего пути герой возьмёт один из готовых, как любой, кого собрали вы сами.</p>` : ''}
    ${writing ? '' : seatRow(desk, 'g-made-seat', instead)}
    ${otherSide(made)}${twoPaths(made)}
    ${
      writing
        ? ''
        : h`<p class="words">${made.left.paths ? ink({ act: 'g-made-paths' }, made.woven ? 'Написать пути иначе' : 'Написать путь ещё раз', { mark: 'quill', off }) : ''}${made.left.figure && figure?.state !== 'busy' ? ink({ act: 'g-made-figure' }, made.figure ? 'Другая фигурка' : 'Раскрасить фигурку ещё раз', { mark: 'eye', off }) : ''}</p>${backForm(off)}`
    }
    <details><summary>История героя</summary><div class="made-story">${told}</div></details></div>`;
}

export function made(desk: Desk): Spread {
  const shop = shopOf(desk.campaign);
  return masterKey()
    ? { left: listPage(desk, shop), right: rightPage(desk, shop) }
    : { left: enterPage(shop), right: rightPage(desk, { ...shop, open: null }) };
}

/** The way here, beside «Новый герой»; nothing where no studio answers. */
export function madeWay(desk: Desk): Html {
  if (!possible(desk.campaign)) return raw('');
  const waiting = (shopOf(desk.campaign).list ?? []).filter(
    (x) => x.stand === 'offered' || (x.stand === 'taken' && !isBusy(x)),
  );
  const [first] = waiting;
  return ink(
    { act: 'g-tab', data: { tab: 'made' } },
    first ? `Ждёт за дверью: ${first.who?.name ?? 'герой'}` : 'Герой игрока: портрет и история',
    { mark: 'crown', key: 'made', ...(first ? { extra: 'main' } : {}) },
  );
}

// ---- The presses ----

/** What the open book does for these pages: drawn again, or told of something. */
interface Book {
  readonly draw: () => void;
  readonly say: (text: string) => void;
}
let book: Book | null = null;

function put(shop: Shop, made: MadeForMaster): void {
  const list = shop.list ?? [];
  shop.list = list.some((x) => x.id === made.id)
    ? list.map((x) => (x.id === made.id ? made : x))
    : [...list, made];
}
/** The address of the hero's sheet, as the card on the table shows it: the phone goes on to it. */
function sheetAddress(campaign: Campaign, key: string): string {
  const table = atTable(campaign);
  const hero = (table.roster ?? table.heroes).filter((x) => x.key === key).at(-1);
  return hero ? (seatAddress(table, hero).split('#')[1] ?? '') : '';
}

async function look(desk: Desk, shop: Shop): Promise<void> {
  if (!masterKey()) return;
  shop.list = await heroesOf(desk.campaign.id);
  // Somebody sits here and the studio never heard of it: said again, or the player's phone would wait for ever.
  for (const x of shop.list) {
    const own = x.stand === 'taken' && !isBusy(x) ? seatedAs(desk.campaign, x.id) : undefined;
    if (own)
      put(shop, await masterDoes(x.id, 'seat', { seat: sheetAddress(desk.campaign, own.key) }));
  }
  if (shop.open && !openHero(shop)) shop.open = null;
  shop.open ??= shop.list.find((x) => x.stand !== 'seated')?.id ?? null;
  shop.left = await codeLeft();
}

/** One press at a time: the page says when the studio did not do it. */
async function ask(shop: Shop, what: string, work: () => Promise<void>): Promise<void> {
  if (shop.busy) return;
  Object.assign(shop, { busy: what, trouble: '', sure: false });
  book?.draw();
  try {
    await work();
  } catch (error) {
    const status = error instanceof StudioError ? error.status : -1;
    if (status === 401) forgetKey();
    shop.trouble =
      what === 'enter' && status === 404
        ? 'Такого кода нет. Проверьте буквы.'
        : troubleWords(status);
  } finally {
    shop.busy = null;
    book?.draw();
  }
}

/** The hero sits down: a hero of the table's own (ADR 0122) with the studio's face and paths. */
async function sitDown(desk: Desk, shop: Shop, hero: MadeForMaster): Promise<void> {
  const { campaign } = desk;
  const { who, story } = hero;
  const sheet = sheetOf(hero);
  if (!who || !story || !sheet) return;
  keepSheet(sheet);
  const wears = { book: STUDIO, hero: hero.id };
  const undo = ownListBefore(campaign.id);
  const key = keepOwnHero(campaign.id, { name: who.name, build: who.build, face: wears });
  const before = campaign.heroes.map((x) => x.key);
  const stay = before.filter((x) => x !== shop.instead);
  await meetFaces([wears]).catch(() => undefined);
  const roster = [...(campaign.roster ?? campaign.heroes), { key } as Hero];
  seatAll({ ...campaign, roster }, [...stay, key]);
  keepBelongings(campaign, key, { about: story.about });
  try {
    put(shop, await masterDoes(hero.id, 'seat', { seat: sheetAddress(campaign, key) }));
  } catch (error) {
    // Refused: nobody sits down. Unheard, or heard and not answered: the hero sits, and `look` says it again.
    if (error instanceof StudioError && error.status > 0 && error.status < 500) {
      undo();
      seatAll(campaign, before);
      throw error;
    }
  }
  carryFight(campaign, [...stay, key]);
  Object.assign(shop, { instead: null });
  Object.assign(desk.ui, { tab: 'heroes', hero: key, side: 'r' });
  keepTab(campaign.id, 'heroes', key);
  openAnew(`${who.name} за столом. Телефон игрока откроет лист сам, бои пересчитаны.`);
}

const typed = (name: string): string =>
  document
    .querySelector<HTMLInputElement | HTMLTextAreaElement>(`.grimoire [data-made="${name}"]`)
    ?.value.trim() ?? '';

/** True when the book is to be drawn again, null for another's press. */
export function pressMade(desk: Desk, act: string, data: DOMStringMap): boolean | null {
  if (!act.startsWith('g-made-')) return null;
  const { campaign, ui } = desk;
  const shop = shopOf(campaign);
  const hero = openHero(shop);
  const does = (what: 'take' | 'back' | 'figure' | 'paths', body = {}) => {
    if (hero)
      void ask(shop, what, async () => {
        put(shop, await masterDoes(hero.id, what, body));
        shop.left = await codeLeft();
      });
  };
  if (act !== 'g-made-drop') shop.sure = false;
  switch (act) {
    case 'g-made-enter':
      void ask(shop, 'enter', async () => {
        const { name } = await enterCode(typed('code'));
        await look(desk, shop);
        book?.say(`Мастерская открыта: «${name}».`);
      });
      return false;
    case 'g-made-forget':
      forgetKey();
      Object.assign(shop, { list: null, left: null, open: null, trouble: '' });
      return true;
    case 'g-made-invite':
      void ask(shop, 'invite', async () => {
        const { id } = await invite(campaign.id);
        await look(desk, shop);
        shop.open = id;
        ui.side = 'r';
      });
      return false;
    case 'g-made-open':
      Object.assign(shop, { open: data['id'] ?? null, instead: null });
      ui.side = 'r';
      return true;
    case 'g-made-take':
      does('take');
      return false;
    case 'g-made-back':
      does('back', { word: typed('word') });
      return false;
    case 'g-made-paths':
      does('paths');
      return false;
    case 'g-made-figure':
      does('figure');
      return false;
    case 'g-made-seat':
      shop.instead = data['key'] ?? '';
      return true;
    case 'g-made-sit':
      if (!hero) return false;
      if (shop.instead === null && campaign.heroes.length >= MOST_AT_TABLE) {
        book?.say('Мест за столом больше нет. Выберите, вместо кого сядет герой.');
        return false;
      }
      void ask(shop, 'sit', () => sitDown(desk, shop, hero));
      return false;
    case 'g-made-print':
      Object.assign(ui, { tab: 'path', hero: data['key'] ?? null, side: 'l' });
      return true;
    case 'g-made-drop':
      if (!shop.sure) {
        shop.sure = true;
        return true;
      }
      if (hero)
        void ask(shop, 'drop', async () => {
          await letGo(hero.id);
          shop.open = null;
          await look(desk, shop);
        });
      return false;
    default:
      return false;
  }
}

const NEAR_MS = 3_000;
const FAR_MS = 20_000;

/**
 * Looks at the studio while a hero is in the making: often on its own page, now and then from any other, so
 * that the master is told when a player hands a hero over and when the book has written the paths.
 */
export function watchMade(desk: Desk, tools: Book): () => void {
  const { campaign, ui } = desk;
  const shop = shopOf(campaign);
  book = tools;
  let gone = false;
  let timer = 0;
  let looked = 0;
  const stands = () =>
    new Map(
      (shop.list ?? []).map((x) => [x.id, x.stand === 'taken' && isBusy(x) ? 'writing' : x.stand]),
    );
  const step = async () => {
    // The page may be opened between two looks from afar: then the next one is near.
    const due = Date.now() - looked >= (ui.tab === 'made' ? NEAR_MS : FAR_MS) - 100;
    const waits = due && (shop.list === null || shop.list.some((x) => x.stand !== 'seated'));
    if (!document.hidden && !shop.busy && masterKey() && ((due && ui.tab === 'made') || waits)) {
      const [was, before] = [stands(), JSON.stringify([shop.list, shop.left])];
      const known = shop.list !== null;
      looked = Date.now();
      try {
        await look(desk, shop);
      } catch (error) {
        if (error instanceof StudioError && error.status === 401) forgetKey();
        // Anything else: the next look may find the studio again.
      }
      if (gone) return;
      if (known)
        for (const x of shop.list ?? []) {
          const name = x.who?.name ?? 'Герой';
          // The page that lies open says it itself.
          if (ui.tab === 'made') continue;
          if (x.stand === 'offered' && was.get(x.id) !== 'offered')
            tools.say(`${name}: игрок отдал вам героя. Он ждёт на закладке «Герои».`);
          if (x.stand === 'taken' && !isBusy(x) && was.get(x.id) === 'writing')
            tools.say(`${name}: путь написан, героя можно сажать за стол.`);
        }
      if (before !== JSON.stringify([shop.list, shop.left])) tools.draw();
    }
    if (!gone) timer = window.setTimeout(() => void step(), NEAR_MS);
  };
  if (!campaign.mine)
    void studioThere().then((yes) => {
      if (gone) return;
      const news = yes !== studio;
      studio = yes;
      if (!yes) return;
      if (news) tools.draw();
      void step();
    });
  return () => {
    gone = true;
    window.clearTimeout(timer);
    if (book === tools) book = null;
  };
}
