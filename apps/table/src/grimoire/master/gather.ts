import { figureName } from '../../short-names.ts';
import { heroLink, qr } from '../../dm/atlas.ts';
import { playedOut, roadAfter } from '../../dm/evening-close.ts';
import type { Leaf } from '../../dm/leaves.ts';
import type { Campaign } from '../../data.ts';
import {
  EVENING_GAP_MS,
  evenings,
  eveningOn,
  journalOf,
  lastEvening,
  spoken,
} from '../../dm/journal.ts';
import { seatOf } from '../../dm/phones.ts';
import { marksOf } from '../../dm/path.ts';
import { placeOf, keepPlace } from '../../dm/place.ts';
import { toldLast, toldTonight } from '../../dm/told.ts';
import { h, raw, type Html } from '../../html.ts';
import { unsaved } from '../../keep.ts';
import { openTvWindow, show, type TvView } from '../../link.ts';
import { rehearsing } from '../../dm/rehearsal.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { evening } from '../../words.ts';
import { face, ink, pageHead, seal, sign } from '../kit.ts';
import { cx } from '../view.ts';
import { same } from './plate.ts';
import { lies } from './casting.ts';
import { chapterAt, leafAt, placeAt, type Desk } from './desk.ts';
import { tableSeen } from './glance.ts';
import { seatCount, seatFaces, type Spread } from './leaves.ts';
import { tonight } from './tonight.ts';

/**
 * «Сбор»: all that is done before the first word, on one spread. Who plays, whose phone is here,
 * the table on the TV: each says how it stands, none is obliged. One seal begins the evening.
 */
export const seatsView = ({ campaign }: Desk): Extract<TvView, { kind: 'seats' }> => ({
  kind: 'seats',
  heroes: campaign.heroes.map((hero) => hero.key),
  ready: campaign.heroes.filter((hero) => seatOf(campaign.id, hero.key) > 0).map((x) => x.key),
});

/**
 * The spread the next evening begins at: where the ribbon lies, or, when an evening was closed
 * there, the one after it.
 */
export function beginAt(desk: Desk): number {
  const { campaign, leaves, ui } = desk;
  // Before the first evening the book only was read: wherever it lies open, the story begins at its
  // beginning (a master who had read on to the last evening began with it, 2026-12-24).
  if (!evenings(journalOf(campaign)).length) {
    const first = leaves.findIndex((leaf) => leaf.kind === 'chapter');
    if (first >= 0) return first;
  }
  const ribbon = placeOf(campaign, leaves, 'ribbon');
  const here = ribbon === null ? undefined : leaves[ribbon];
  const n = here && 'chapter' in here ? here.chapter : chapterAt(desk);
  const road = playedOut(campaign, n) ? roadAfter(campaign, n) : null;
  const next = road?.choose ? undefined : road?.next?.number;
  const at = leaves.findIndex((leaf) => leaf.kind === 'chapter' && leaf.chapter === next);
  if (at >= 0) return at;
  // Where the book lets the table choose, the evening is the one the master has opened.
  return road?.choose ? ui.index : (ribbon ?? ui.index);
}

/** An evening that was closed a little while ago: the table has not left yet. */
export function justClosed(campaign: Campaign): boolean {
  const last = evenings(journalOf(campaign)).at(-1)?.at(-1);
  return last?.kind === 'end' && Date.now() - last.at < EVENING_GAP_MS;
}

/** «Закончить вечер» away from an evening's last page: the table gets its leaf all the same. */
export function layTonight({ campaign }: Desk): void {
  const told = toldTonight(campaign, evenings(journalOf(campaign)).at(-1) ?? []);
  if (told.lines.length) show(campaign.id, told);
}

/** What an evening begins with on the table: its name, or the place it stopped at. */
export function firstView(desk: Desk): TvView {
  const leaf = leafAt(desk);
  const place = placeAt(desk);
  return leaf.kind === 'chapter' || !place
    ? { kind: 'title', chapter: chapterAt(desk) }
    : { kind: 'scene', place };
}

/** The evening begins: `begin` writes it into the chronicle, the table and the ribbon follow. */
export function beginEvening(desk: Desk, begin: () => void, at = beginAt(desk)): void {
  const { campaign, leaves, ui } = desk;
  if (at !== ui.index) Object.assign(ui, { index: at, sub: 0, item: null });
  begin();
  ui.before = null;
  show(campaign.id, firstView(desk), null, 'fresh');
  for (const mark of ['ribbon', 'page', 'story'] as const)
    keepPlace(campaign, leaves, mark, ui.index);
}

function part(n: number, name: string, done: boolean, state: string | Html, inside: Html): Html {
  return h`<li data-k="g-${n}" class="${cx(done && 'is-done')}"><span class="gather-mark" aria-hidden="true">${done ? '✓' : String(n)}</span><div><h3>${name}<small>${state}</small></h3>${inside}</div></li>`;
}

function phones(desk: Desk, seen: boolean): Html {
  const { campaign, look } = desk;
  if (!relayAvailable())
    return h`<p class="soft">Здесь телефоны не слышно. Коснитесь лица, и код героя откроется во весь экран; броски игроки назовут вслух.</p>${codes()}`;
  if (!navigator.onLine)
    return h`${codes()}<p class="soft">Сети нет, и телефоны сейчас не подключатся. Бросайте кости здесь или вписывайте сумму, которую назвал игрок: книга играет и так.</p>`;
  const laid = lies(desk).kind === 'seats';
  return h`${codes()}<p class="soft">${
    seen
      ? laid
        ? 'Карты лежат на столе: каждый наводит камеру на свою.'
        : 'Положите карты героев на стол, и каждый наведёт камеру на свою.'
      : 'Откройте стол, и коды лягут там все сразу. Или коснитесь лица, и код героя откроется во весь экран.'
  }</p>${seen && !laid ? h`<p class="words">${ink({ act: 'g-seats' }, 'Положить карты на стол', { mark: 'party', extra: 'main' })}</p>` : ''}`;
  function codes(): Html {
    return h`<ul class="gather-phones">${campaign.heroes.map((hero) => {
      const here = seatOf(campaign.id, hero.key) > 0;
      return h`<li data-k="p-${hero.key}" class="${cx(here && 'is-here')}"><button type="button" data-act="qr-big" data-hero="${hero.key}" data-name="${hero.name}" aria-label="${hero.name}: ${here ? 'телефон на связи' : 'телефона ещё нет'}. Показать код крупно">${face(look.face(hero.key))}<span class="lit">${sign('candle')}</span><b>${figureName(hero.name)}</b>${qr(heroLink(campaign, hero), `Код героя ${hero.name}`)}</button></li>`;
    })}</ul>`;
  }
}

/** The scene an evening that stopped half-way goes on with. */
function sceneName(campaign: Campaign, leaf: Leaf | undefined): string {
  if (leaf?.kind !== 'scene') return 'конец вечера';
  const chapter = campaign.chapters.find((c) => c.number === leaf.chapter);
  return `«${chapter?.pages[leaf.page]?.title ?? ''}»`;
}

/** The story lies open at another page than the evening would begin with: it can begin there. */
function elsewhere(desk: Desk): Html {
  const { campaign, leaves, ui } = desk;
  const leaf = leaves[ui.index];
  if (ui.index === beginAt(desk) || (leaf?.kind !== 'scene' && leaf?.kind !== 'chapter'))
    return raw('');
  const name =
    leaf.kind === 'scene'
      ? sceneName(campaign, leaf)
      : `«${campaign.chapters.find((c) => c.number === leaf.chapter)?.title ?? ''}»`;
  return ink({ act: 'g-begin', data: { at: ui.index } }, `Начать с открытой страницы: ${name}`, {
    mark: 'candle',
    key: 'begin-here',
  });
}

/** The one press that begins the evening, or leads back to it; a phone has it at its foot too. */
export function beginSeal(desk: Desk): Html {
  const { campaign, leaves } = desk;
  const lines = journalOf(campaign);
  if (eveningOn(lines))
    return seal({ act: 'g-tab', data: { tab: 'story' } }, 'К сцене', 'candle', { big: true });
  if (rehearsing(campaign.id))
    return seal({ act: 'g-tab', data: { tab: 'story' } }, 'К репетиции', 'candle', { big: true });
  const first = leaves[beginAt(desk)];
  // An evening closed at its very beginning goes on: it is not the first time it begins.
  const again = first?.kind === 'chapter' && lines.some((line) => line.chapter === first.chapter);
  const words = !lastEvening(lines)
    ? campaign.chapters.length > 1 && first?.kind === 'chapter'
      ? `Начать ${evening(first.chapter).toLowerCase()}`
      : 'Начать вечер'
    : first?.kind === 'chapter'
      ? `${again ? 'Продолжить' : 'Начать'} ${evening(first.chapter).toLowerCase()}`
      : `Продолжить: ${sceneName(campaign, first)}`;
  return seal({ act: 'g-begin' }, words, 'candle', { big: true });
}

export function gather(desk: Desk): Spread {
  const { campaign } = desk;
  const first = desk.leaves[beginAt(desk)];
  const fresh = first?.kind === 'chapter';
  const n = fresh ? first.chapter : chapterAt(desk);
  const chapter = campaign.chapters.find((c) => c.number === n);
  const lines = journalOf(campaign);
  const all = evenings(lines);
  const on = eveningOn(lines);
  const count = campaign.heroes.length;
  const here = seatsView(desk).ready.length;
  const seen = tableSeen(campaign.id);
  const before = lastEvening(lines);
  const told = before ? all.find((x) => x[0]?.at === before.start) : undefined;
  const again = !on && told ? toldLast(campaign, told) : null;
  const reminded = again !== null && same(lies(desk), again);
  const over = !on && justClosed(campaign);
  const began = all.at(-1)?.[0]?.at ?? Date.now();
  const other = elsewhere(desk);
  const practice = ink(
    { act: 'g-practice' },
    rehearsing(campaign.id) ? 'Закончить репетицию' : 'Прорепетировать без записи',
    { mark: 'table', key: 'practice' },
  );
  return {
    left: h`<div class="card" data-k="gather">${pageHead('Сбор', 'Три дела перед игрой. Обязательных среди них нет.')}<ol class="gather">
      ${part(1, 'Кто за столом', true, seatCount(desk), seatFaces(desk))}
      ${part(
        2,
        'Стол на телевизоре',
        seen,
        seen ? 'открыт' : 'не открыт',
        h`<p class="soft">${seen ? 'Всё, что вы кладёте на стол, видят игроки. Маленький стол внизу страниц показывает то же самое.' : 'Телевизор станет игровым столом. Перетащите на него второе окно и нажмите «На весь экран».'}</p>
        <p class="words">${ink({ act: 'g-tv' }, seen ? 'Открыть ещё один экран' : 'Открыть на телевизоре', { mark: 'eye', extra: seen ? '' : 'main' })}${relayAvailable() ? ink({ act: 'g-far' }, 'На другом устройстве', { mark: 'eye' }) : ''}</p>`,
      )}
      ${part(3, 'Телефоны игроков', here > 0 && here === count, !navigator.onLine ? 'нет сети' : relayAvailable() ? (here ? `на связи ${String(here)} из ${String(count)}` : 'пока никого') : 'без связи', phones(desk, seen))}</ol></div>`,
    right: h`<div class="card" data-k="gather-r">${over ? pageHead('Вечер закончен', 'Всё сохранено. Книга помнит страницу и ждёт следующей встречи.') : pageHead(chapter?.title ?? campaign.title, '', evening(n))}<div class="mirror" data-own data-k="mirror-in"></div>
      <div class="how">${
        on
          ? h`<p>Вечер идёт ${spoken(Math.max(1, Math.round((Date.now() - began) / 60_000)))}.</p><div class="begin">${beginSeal(desk)}</div><p class="words">${ink({ act: 'evening-end' }, 'Закончить вечер', { mark: 'candle', key: 'end' })}</p><p class="words">${ink({ act: 'g-tab', data: { tab: 'truth' } }, 'Вся правда', { mark: 'key', key: 'truth' })}${ink({ act: 'g-tab', data: { tab: 'about' } }, 'О чём эта книга', { mark: 'quill', key: 'about' })}${ink({ act: 'g-tab', data: { tab: 'help' } }, 'Как устроена книга', { mark: 'quill', key: 'help' })}</p>`
          : h`<div class="${cx('begin', Boolean(again?.lines.length) && 'is-two')}">${again?.lines.length ? seal({ act: 'cast', data: { view: JSON.stringify(again) } }, reminded ? 'Убрать со стола' : 'Напомнить, что было', 'letter', { big: true, key: 'again' }) : ''}${beginSeal(desk)}</div>${other.text || over ? h`<p class="words">${other}${over ? h`${ink({ act: 'g-reopen' }, 'Вернуть вечер: закончили по ошибке', { mark: 'turn', key: 'reopen' })}${ink({ act: 'g-drop' }, 'Это была проба: стереть', { key: 'drop' })}` : ''}</p>` : ''}
          <p class="soft">${
            over
              ? 'Лист об этом вечере лежит на столе. В следующий раз начните с той же печати.'
              : again?.lines.length
                ? 'Лист о прошлом вечере прочтите вслух, пока все садятся. Нужную страницу книга откроет сама.'
                : 'На стол ляжет название вечера, а книга откроет первую сцену. Летопись и часы пойдут сами.'
          }</p>
          ${over || all.length ? '' : h`<p class="words first-time">${ink({ act: 'g-tab', data: { tab: 'school' } }, 'Ведёте впервые?', { mark: 'candle', key: 'school' })}${practice}</p>`}${over ? '' : tonight(desk, chapter)}<p class="words">${marksOf(campaign).played.includes(campaign.chapters.at(-1)?.number ?? 0) ? ink({ act: 'g-go-on' }, 'Повести героев в другую книгу', { mark: 'party', key: 'go-on' }) : ''}${campaign.mine ? ink({ act: 'pen-up', data: { to: 'story' } }, 'Писать дальше', { mark: 'quill', key: 'write' }) : ''}${ink({ act: 'g-tab', data: { tab: 'story' } }, 'Сначала почитать самому', { key: 'read' })}${ink({ act: 'g-tab', data: { tab: 'about' } }, campaign.mine ? 'Название и переплёт' : 'О чём эта книга', { mark: 'quill', key: 'about' })}${ink({ act: 'g-tab', data: { tab: 'truth' } }, 'Вся правда', { mark: 'key', key: 'truth' })}${ink({ act: 'g-tab', data: { tab: 'help' } }, 'Как устроена книга', { mark: 'quill', key: 'help' })}${over || all.length ? practice : ''}${over && unsaved() ? ink({ act: 'g-save' }, 'Сохранить игру в файл', { mark: 'key', key: 'save' }) : ''}</p>`
      }</div></div>`,
  };
}

/** The second window for the TV; before the first word it is laid with the heroes' cards. */
export function openTv(desk: Desk, say: (text: string) => void): void {
  void openTvWindow(desk.campaign.id).then((done) => {
    if (!done)
      say(
        'Браузер не открыл второе окно. Разрешите ему всплывающие окна, или положите стол на этот экран: закладка «Стол».',
      );
    else say('Стол открыт во втором окне: перенесите его на телевизор.');
    if (done && desk.ui.tab === 'gather' && lies(desk).kind === 'cover' && relayAvailable())
      show(desk.campaign.id, seatsView(desk));
  });
}

/**
 * Keeps what depends on others fresh: whose phone is here, whether the TV answers. The cards on the
 * table turn over as the players sit down.
 */
export function watchSeats(desk: Desk, draw: () => void): () => void {
  let was = '';
  const look = () => {
    const seats = seatsView(desk);
    const now = `${String(navigator.onLine)}:${seats.heroes.join()}:${seats.ready.join()}:${String(tableSeen(desk.campaign.id))}`;
    if (now === was) return;
    was = now;
    const lying = lies(desk);
    if (
      lying.kind === 'seats' &&
      (lying.ready.join() !== seats.ready.join() || lying.heroes.join() !== seats.heroes.join())
    )
      show(desk.campaign.id, seats);
    draw();
  };
  const timer = window.setInterval(look, 1200);
  return () => {
    window.clearInterval(timer);
  };
}
