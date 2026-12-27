import type { Campaign, Place } from '../../data.ts';
import { marksOf } from '../../dm/path.ts';
import { drawRumour, markRumour, rumoursOf, rumoursTold, truthOf } from '../../dm/rumours.ts';
import { scenePlayed } from '../../dm/script.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { current } from '../../link.ts';
import { evening } from '../../words.ts';
import { hush, ink, pageHead, picture, pressing, seal, word } from '../kit.ts';
import { cx } from '../view.ts';
import { plate, same } from './plate.ts';
import type { Desk } from './desk.ts';
import type { Spread } from './leaves.ts';
import { keyed } from './lists.ts';

/**
 * «Мир»: the land itself, for the evening when the table goes where the script did not lead. The
 * map is keyed with numbers as in the old modules, so no name lies on another; behind a number are
 * the painting, what is there, whom one meets and what can be found. Under the map, what the book
 * keeps for such an hour: what people say, one by chance, and places that no scene needs.
 */
interface Scene {
  readonly to: number;
  readonly chapter: number;
  readonly title: string;
  readonly played: boolean;
}

/** The whole land, when the book describes it as a place of its own. */
const landOf = (campaign: Campaign): Place | undefined =>
  Object.values(campaign.places).find(
    (x) => !(campaign.worldMap?.pins ?? []).some((pin) => pin.place === x.key),
  );

function scenesAt({ campaign, leaves, look }: Desk, place: string): readonly Scene[] {
  return leaves.flatMap((leaf, to) => {
    if (leaf.kind !== 'scene') return [];
    const page = campaign.chapters.find((c) => c.number === leaf.chapter)?.pages[leaf.page];
    if (!page || look.placeOfPage(page) !== place) return [];
    const played = scenePlayed(campaign, page.key, page.steps ?? [], page.readAloud);
    return [{ to, chapter: leaf.chapter, title: page.title, played }];
  });
}

/** Whom the book's scenes bring to a place. */
function peopleAt({ campaign, look }: Desk, place: string): readonly string[] {
  const met = campaign.chapters
    .flatMap((c) => c.pages)
    .filter((page) => look.placeOfPage(page) === place)
    .flatMap((page) => (page.people ?? []).map((one) => one.person));
  return [...new Set(met)].filter((key) => campaign.people.some((x) => x.key === key));
}

function map(desk: Desk, here: string | null): Html {
  const { campaign, ui } = desk;
  const { worldMap } = campaign;
  if (!worldMap) return raw('');
  return h`<figure class="keyed">${picture(worldMap.src)}${worldMap.pins.map((pin, i) => {
    const name = campaign.places[pin.place]?.name ?? '';
    return h`<button type="button" data-k="pin-${pin.place}" class="${cx('pin', ui.place === pin.place && 'on', pin.place === here && 'here')}" style="left:${(pin.x * 100).toFixed(2)}%;top:${(pin.y * 100).toFixed(2)}%" ${pressing({ act: 'g-place', data: { key: pin.place } })} aria-pressed="${String(ui.place === pin.place)}" aria-label="${String(i + 1)}. ${name}${pin.place === here ? ', стол здесь' : ''}" title="${name}">${i + 1}</button>`;
  })}</figure>`;
}

function place(desk: Desk, open: Place): Html {
  const { campaign, look } = desk;
  const scenes = scenesAt(desk, open.key);
  const found = marksOf(campaign).found;
  const clues = campaign.clues.filter((clue) => clue.place === open.key);
  const people = peopleAt(desk, open.key);
  return h`<div class="card" data-k="place-${open.key}">${pageHead(open.name)}
    ${open.img ? plate(desk, look.place(open.key), open.name, { kind: 'scene', place: open.key }) : ''}
    <div class="how">${paragraphs(open.description)}
      ${people.length ? h`<p class="words"><b>Кого здесь встретят.</b> ${people.map((key) => ink({ act: 'g-person', data: { key } }, campaign.people.find((x) => x.key === key)?.name ?? ''))}</p>` : ''}
      ${clues.length ? h`<p class="words"><b>Что можно найти.</b> ${clues.map((clue) => ink({ act: 'g-find', data: { key: clue.key } }, `${clue.name}${found.includes(clue.key) ? ', найдено' : ''}`))}</p>` : ''}
      ${scenes.length ? h`<div class="scenes-here"><b>Сцены в этом месте</b><ul>${scenes.map((scene) => h`<li data-k="at-${scene.to}">${ink({ act: 'g-go', data: { to: scene.to } }, scene.title)} <small>${evening(scene.chapter).toLowerCase()}${scene.played ? ', сыграна' : ''}</small></li>`)}</ul></div>` : h`<p class="soft">Сцены здесь нет: место ваше, рассказывайте своими словами.</p>`}
    </div></div>`;
}

function rumours(desk: Desk): Html {
  const { campaign, ui } = desk;
  const all = rumoursOf(campaign);
  const told = rumoursTold(campaign);
  const open = ui.rumour === null ? undefined : all[ui.rumour];
  const heard = ui.rumour !== null && told.includes(ui.rumour);
  return h`<div class="card" data-k="rumours">${pageHead('Что здесь говорят', told.length ? `Столу рассказано ${String(told.length)} из ${String(all.length)}.` : 'Слух для трактира, дороги и костра. Правда ли это, знаете только вы.')}
    ${
      open
        ? h`<article class="note rumour" data-k="r-${ui.rumour ?? 0}"><p>${open.text}</p></article><div class="how">${hush(h`<p><b>${truthOf(open)}.</b> ${open.note ?? ''}</p>`)}
          <p class="words">${ink({ act: 'g-rumour-told', data: { n: ui.rumour ?? 0 } }, heard ? 'Стол этого не слышал' : 'Рассказано столу', { mark: 'quill', key: 'told' })}</p></div>`
        : picture(desk.look.margin('g-raven'), 'margin1')
    }
    <div class="how"><div class="do1">${seal({ act: 'g-rumour' }, open ? 'Другой слух' : 'Вытянуть слух', 'die', { big: true, key: 'draw' })}</div>
    <details data-k="rumours-all"><summary>Все слухи книги</summary><ol class="told-list">${all.map(
      (one, n) =>
        h`<li data-k="ru-${n}" class="${cx(told.includes(n) && 'told')}"><button type="button" ${pressing({ act: 'g-rumour-open', data: { n } })}>${one.text}<small>${truthOf(one)}${told.includes(n) ? ', рассказано' : ''}</small></button></li>`,
    )}</ol></details></div></div>`;
}

function spare(desk: Desk): Html {
  const list = desk.campaign.pocket?.places ?? [];
  const open = list[desk.ui.spare] ?? list[0];
  if (!open) return raw('');
  return h`<div class="card" data-k="spare">${pageHead('Места без сцены', 'Когда стол свернул с дороги: прочтите и играйте дальше.')}
    <p class="words">${list.map((one, n) => word({ act: 'g-spare', data: { n } }, one.name, one === open))}</p>
    <div class="how"><p class="aloud">${open.text}</p></div></div>`;
}

/** The first look at this world, read aloud once. */
function opening({ campaign }: Desk): Html {
  const land = landOf(campaign);
  const view = { kind: 'map' as const, here: null };
  const lies = same(current(campaign.id)?.view, view);
  return h`<div class="card" data-k="opening">${pageHead('Первый взгляд', 'Прочтите вслух, когда стол видит этот мир впервые.')}
    <div class="how"><div class="aloud">${paragraphs(campaign.world.opening ?? land?.description)}</div>
    ${campaign.worldMap ? h`<div class="do1">${seal({ act: 'cast', data: { view: JSON.stringify(view) } }, lies ? 'Убрать карту со стола' : 'Карту на стол', 'eye', { big: true, key: 'map' })}</div>` : ''}
    ${land && campaign.world.opening ? hush(h`<p><b>${land.name}.</b> ${land.description}</p>`) : ''}</div></div>`;
}

export function world(desk: Desk): Spread {
  const { campaign, look, ui } = desk;
  const here = tableAt(desk);
  const places = keyed(campaign);
  const open = ui.place === null ? undefined : campaign.places[ui.place];
  const near = (what: 'rumours' | 'spare', words: string) =>
    word({ act: 'g-near', data: { what } }, words, ui.near === what);
  return {
    left: h`<div class="card" data-k="world">${pageHead(campaign.world.worldName ?? 'Мир', 'Куда бы стол ни пошёл, начните отсюда.')}
      <p class="words"><b>Под рукой.</b> ${word({ act: 'g-near', data: { what: '' } }, 'первый взгляд', !ui.near && !open, 'first')}${rumoursOf(campaign).length ? near('rumours', 'слухи') : ''}${campaign.pocket?.places?.length ? near('spare', 'места без сцены') : ''}</p>${map(desk, here)}
      <ol class="keys">${places.map(
        (one, i) =>
          h`<li data-k="key-${one.key}"><button type="button" class="${cx(one === open && 'on', one.key === here && 'here')}" ${pressing({ act: 'g-place', data: { key: one.key } })} aria-pressed="${String(one === open)}"><b>${i + 1}</b><span>${one.name}${one.key === here ? h` <em>стол здесь</em>` : ''}</span></button></li>`,
      )}</ol>
      ${campaign.worldMap ? '' : picture(look.margin('g-raven'), 'margin1')}</div>`,
    right:
      ui.near === 'rumours'
        ? rumours(desk)
        : ui.near === 'spare'
          ? spare(desk)
          : open
            ? place(desk, open)
            : opening(desk),
  };
}

/** The place that lies on the table now, or null. */
export function tableAt({ campaign }: Desk): string | null {
  const view = current(campaign.id)?.view;
  return view?.kind === 'scene' ? view.place : null;
}

/** The presses of this spread; null when the press is not one of them. */
export function pressWorld(desk: Desk, act: string, data: DOMStringMap): boolean | null {
  const { ui, campaign } = desk;
  const at = Number(data['n'] ?? 0);
  switch (act) {
    case 'g-place':
      Object.assign(ui, { tab: 'world', side: 'r', near: null, place: data['key'] ?? null });
      return true;
    case 'g-near': {
      const what = data['what'];
      const near = what === 'rumours' || what === 'spare' ? what : null;
      Object.assign(ui, { side: 'r', near, place: null });
      return true;
    }
    case 'g-spare':
      ui.spare = at;
      return true;
    case 'g-rumour':
      ui.rumour = drawRumour(campaign, ui.rumour);
      return true;
    case 'g-rumour-open':
      ui.rumour = at;
      return true;
    case 'g-rumour-told':
      markRumour(campaign, at, !rumoursTold(campaign).includes(at));
      return true;
    default:
      return null;
  }
}
