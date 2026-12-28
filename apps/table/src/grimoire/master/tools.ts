import type { Campaign, Chapter, Encounter, Handout, Hero, Item } from '../../data.ts';
import { figureName } from '../../short-names.ts';
import { dieRefusal, diceOf } from '../../dm/hero-bag.ts';
import { hitPointsCell } from '../../dm/hero-health.ts';
import { allFights, fightOf, isOwnFight } from '../../dm/own-fight.ts';
import { seatOf } from '../../dm/phones.ts';
import { defeatFork } from '../../dm/forks.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { current } from '../../link.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { plural } from '../../words.ts';
import { face, ink, pageHead, picture, pressing, seal, sign, word } from '../kit.ts';
import { brawlCard, brawlSeal } from './brawl.ts';
import { checkCard, checkSeal, stepWays } from './check.ts';
import { castSeal } from './casting.ts';
import { chapterAt, leafAt, placeAt, type Desk, type Tool } from './desk.ts';
import { plate } from './plate.ts';
import { chapterOf, itemsOf, pageOf } from './script.ts';
import { openItem } from './story.ts';
import { warCard } from './war-card.ts';

/** The great deeds under the seals, written on the right page while the story stays on the left. */
export const SEALS: readonly (readonly [Tool | 'dice', string, string])[] = [
  ['check', 'Проверка', 'die'],
  ['fight', 'Бой', 'swords'],
  ['rest', 'Привал', 'camp'],
  ['give', 'Вручить', 'letter'],
  ['dice', 'Кости', 'wheel'],
];

export function sealsRow(desk: Desk, extra = ''): Html {
  const { ui } = desk;
  return h`<div class="seals ${extra}">${SEALS.map(([tool, name, wax]) =>
    seal({ act: 'g-tool', data: { tool } }, name, wax, {
      on: tool === 'dice' ? ui.dice : ui.tool === tool && ui.tab === 'story',
      off: tool === 'fight' && ui.fight !== null,
      key: tool,
    }),
  )}</div>`;
}

function fightsNear(desk: Desk): Encounter[] {
  const { campaign } = desk;
  const here = pageOf(campaign, leafAt(desk))?.encounters ?? [];
  const tonight = chapterOf(campaign, chapterAt(desk))?.encounters ?? [];
  return allFights(campaign).filter(
    (e) => isOwnFight(e.key) || here.includes(e.key) || tonight.includes(e.key),
  );
}

/** The fights: this scene's first, then the evening's, then every other one of the book. */
function fights(desk: Desk): Html {
  const { campaign } = desk;
  const near = fightsNear(desk);
  const others = campaign.encounters.filter((e) => !near.includes(e));
  const [first] = near;
  const open = fightOf(campaign, desk.ui.draft?.from) ?? first;
  const row = (list: typeof near) =>
    h`<ul class="plates fields">${list.map(
      (e) =>
        h`<li data-k="f-${e.key}"><button type="button" class="${e === open ? 'on' : ''}" aria-pressed="${String(e === open)}" ${pressing({ act: 'g-war-look', data: { key: e.key } })}>${picture(e.map?.thumb ?? e.map?.src ?? desk.look.place(e.location))}<span>${e.title}</span></button></li>`,
    )}</ul>`;
  /** The first thing said of a fight: the book's own, or one the table has picked itself. */
  const which = h`<p class="words which-war">${word({ act: 'g-own-war', data: { own: 0 } }, 'из книги', !desk.ui.ownWar)}${word({ act: 'g-own-war', data: { own: 1 } }, 'свой бой', desk.ui.ownWar)}</p>`;
  if (desk.ui.ownWar && open)
    return h`<div class="card" data-k="war-mine">${pageHead('Бой не по книге')}<div class="how">${which}${brawlCard(desk)}</div></div>`;
  if (!open)
    return h`<div class="card" data-k="war-none">${pageHead('Бой', 'В этом вечере боя нет.')}<div class="how">
      ${brawlCard(desk)}${others.length ? h`<details data-k="war-others"><summary>Бои других вечеров</summary>${row(others)}</details>` : picture(desk.look.margin('g-hare'), 'margin1')}</div></div>`;
  const foes = Object.values(open.foes);
  return h`<div class="card" data-k="war-card">${pageHead(open.title, `${campaign.places[open.location]?.name ?? ''}. ${String(foes.length)} ${plural(foes.length, 'противник', 'противника', 'противников')}`)}
    ${campaign.encounters.length ? which : ''}${near.length > 1 ? row(near) : ''}${warCard(desk, open)}
    <div class="how">${defeatFork(campaign, open.key)}
      ${others.length ? h`<details data-k="war-others"><summary>Бои других вечеров</summary>${row(others)}</details>` : ''}</div></div>`;
}

/** A hit die for a wounded hero whose player holds no phone: the book throws it and adds the hits. */
function byFire(campaign: Campaign, hero: Hero): Html {
  if (seatOf(campaign.id, hero.key) || dieRefusal(campaign, hero) === 'хиты полные') return raw('');
  const { sides, left, total } = diceOf(campaign, hero);
  const why = dieRefusal(campaign, hero);
  return why
    ? h`<small class="soft">${why}</small>`
    : h`${ink({ act: 'g-hitdie', data: { hero: hero.key } }, `Кость хитов к${String(sides)}`, { key: 'die' })}<label class="own-die">или своя: <input data-hitdie="${hero.key}" type="number" inputmode="numeric" min="1" max="${sides}" aria-label="Что выпало на кости хитов: ${hero.name}" /></label><small class="soft">${left} из ${total}</small>`;
}
function restWords(campaign: Campaign): string {
  const here = campaign.heroes.filter((hero) => seatOf(campaign.id, hero.key) > 0).length;
  const phones = 'На телефонах появится «Мастер объявил отдых», и каждый отдохнёт на своём листе.';
  const book =
    'За час у огня раненый бросает кости хитов: нажмите под его именем, и книга прибавит хиты. Ночь вернёт и хиты, и кости.';
  return !here
    ? book
    : here === campaign.heroes.length
      ? phones
      : `${phones} Без телефона: ${book[0]?.toLowerCase() ?? ''}${book.slice(1)}`;
}

/** Whether the table looks at the night's camp now. */
function camping({ campaign, look }: Desk): boolean {
  const camp = look.camp();
  const view = current(campaign.id)?.view;
  return camp !== null && view?.kind === 'scene' && view.plate === camp;
}

function rest(desk: Desk): Html {
  const { campaign, look } = desk;
  const camp = look.camp();
  const place = placeAt(desk);
  const src = look.plate(camp ?? undefined) ?? (place ? look.place(place) : null);
  return h`<div class="card" data-k="rest"><figure class="night">${picture(src)}<figcaption><h2>Привал</h2><p>Час у огня вернёт часть хитов и умения. Ночь вернёт всё.</p></figcaption></figure>
    <div class="how"><div class="do1 two-ways">${seal({ act: 'g-rest', data: { long: 0 } }, 'Час у огня', 'camp', { big: true, key: 'short' })}${seal({ act: 'g-rest', data: { long: 1 } }, 'До утра', 'candle', { big: true, key: 'long' })}</div>
    <ul class="resting">${campaign.heroes.map((hero) => h`<li data-k="${hero.key}">${face(look.face(hero.key))}<b>${figureName(hero.name)}</b><span class="hits">${hitPointsCell(campaign, hero)}</span>${byFire(campaign, hero)}</li>`)}</ul>
    <p class="soft">${restWords(campaign)}</p></div></div>`;
}

/** The painted things of the story that no hero carries: the table can look at them (ADR 0129). */
function storyThings(campaign: Campaign): readonly Item[] {
  const carried = new Set(
    (campaign.roster ?? campaign.heroes).flatMap((hero) => hero.items.map((item) => item.key)),
  );
  return Object.values(campaign.items).filter((item) => item.img && !carried.has(item.key));
}

const lettersNear = ({ campaign }: Desk, chapter: Chapter | undefined) =>
  campaign.handouts.filter((x) => chapter?.handouts.includes(x.key));
/** «Вручить» of the master's own. */
const OWN = '*own';
/** The letter that lies open under «Вручить»; undefined while a thing does. */
function letterOpen(desk: Desk): Handout | undefined {
  const { campaign, ui } = desk;
  if (ui.gift === OWN || storyThings(campaign).some((x) => x.key === ui.gift)) return undefined;
  const near = lettersNear(desk, chapterOf(campaign, chapterAt(desk)));
  return campaign.handouts.find((x) => x.key === ui.gift) ?? near[0] ?? campaign.handouts[0];
}

function give(desk: Desk): Html {
  const { campaign, ui } = desk;
  const things = storyThings(campaign);
  const thing = things.find((x) => x.key === ui.gift);
  const wares = things.length
    ? h`<p class="words">${things.map((x) => word({ act: 'g-gift', data: { key: x.key } }, x.name, x === thing))}</p>`
    : raw('');
  const chapter = chapterOf(campaign, chapterAt(desk));
  const near = lettersNear(desk, chapter);
  const others = campaign.handouts.filter((x) => !near.includes(x));
  const open = campaign.handouts.find((x) => x.key === ui.gift) ?? near[0] ?? campaign.handouts[0];
  const own = ui.gift === OWN;
  const mine = word(
    { act: 'g-gift', data: { key: OWN } },
    'своё: вещь, монеты, записка',
    own,
    'own',
  );
  const row = (list: typeof near, more: Html | string = '') =>
    h`<p class="words">${list.map((x) => word({ act: 'g-gift', data: { key: x.key } }, x.title, x === open && !own))}${more}</p>`;
  const letters = near.length ? near : campaign.handouts.slice(0, 1);
  if (thing?.img)
    return h`<div class="card" data-k="give-thing">${pageHead('Вручить', 'Вещи этой истории. Кому досталась, решает стол.')}${wares}
      ${plate(desk, thing.img.src, thing.name, { kind: 'item', item: thing.key }, true)}
      <div class="how"><p class="say">${thing.description}</p>
      ${open ? h`<p class="words">${ink({ act: 'g-gift', data: { key: open.key } }, 'К запискам этого вечера', { mark: 'letter' })}</p>` : ''}</div></div>`;
  // Coins and things of the master's own: whose they are, and the slip opens.
  if (own || !open)
    return h`<div class="card" data-k="give-own">${pageHead('Вручить', open ? 'Вещь, монеты или тайная записка от вас. Кому?' : 'В этой книге нет записок. Вещь или монеты от вас: кому?')}${open ? row(letters, mine) : ''}
      <ul class="who4" style="--n:${Math.max(4, campaign.heroes.length)}">${campaign.heroes.map((hero) => h`<li data-k="${hero.key}"><button type="button" data-act="hero-hand" data-hero="${hero.key}">${face(desk.look.face(hero.key))}<b>${figureName(hero.name)}</b><small>${seatOf(campaign.id, hero.key) ? 'на телефон' : 'запишет книга'}</small></button></li>`)}</ul>
      <div class="how"><p class="soft">Герою с телефоном подарок придёт на телефон. За остальных книга запишет сама: кошелёк и вещи лежат на странице героя.</p>${things.length ? h`<details data-k="give-things"><summary>Вещи этой истории</summary>${wares}</details>` : ''}</div></div>`;
  const here = campaign.heroes.filter((hero) => seatOf(campaign.id, hero.key) > 0);
  return h`<div class="card" data-k="give">${pageHead('Вручить', 'Записки и письма этого вечера.')}${row(letters, mine)}
    <div class="how"><article class="note">${open.title ? h`<h3>${open.title}</h3>` : ''}${paragraphs(open.text)}</article>
    ${
      relayAvailable() && here.length
        ? h`<p><b>Или отдать одному, на телефон:</b></p><p class="words">${here.map((hero) => ink({ act: 'g-hand', data: { hero: hero.key, key: open.key } }, figureName(hero.name), { mark: 'letter' }))}</p>`
        : ''
    }
    ${others.length ? h`<details data-k="give-others"><summary>Записки других вечеров</summary>${row(others)}</details>` : ''}
    ${things.length ? h`<details data-k="give-things"><summary>Вещи этой истории</summary>${wares}</details>` : ''}</div></div>`;
}

export function toolCard(desk: Desk, tool: Tool): Html {
  if (tool === 'check') return checkCard(desk, { from: '', ways: [], text: '' });
  if (tool === 'fight') return fights(desk);
  return tool === 'rest' ? rest(desk) : give(desk);
}

/** What the open card is for, at the foot of the page: it is in view however long the card is. */
export function mainSeal(desk: Desk): Html {
  const { campaign, ui } = desk;
  switch (ui.tool) {
    case 'check':
      return checkSeal(desk, '');
    case 'fight':
      return ui.ownWar || !fightsNear(desk).length ? brawlSeal(desk) : raw('');
    case 'give': {
      const open = letterOpen(desk);
      return open
        ? castSeal(
            desk,
            { kind: 'handout', handout: open.key },
            'Положить на стол',
            'letter',
            'lay',
          )
        : raw('');
    }
    case 'rest':
      // Under the page, where it moves nobody's face when the camp is laid.
      return camping(desk)
        ? ink({ act: 'g-goon' }, 'Идём дальше: вернуть на стол сцену', {
            mark: 'candle',
            extra: 'main',
          })
        : raw('');
    case null: {
      const item = itemsOf(campaign, leafAt(desk))[openItem(desk)];
      return item?.kind === 'roll' && stepWays(desk, item).length
        ? checkSeal(desk, `${item.page}#${String(item.n)}`)
        : raw('');
    }
  }
}

/** The way back to the step of the scene: from a deed's page, and from a page behind another bookmark. */
export const backToStep = (): Html =>
  h`<button type="button" data-act="g-tool" data-tool="" class="runlink">${sign('turn')}<span>К шагу сцены</span></button>`;
export const backToStory = ({ ui }: Desk): Html =>
  h`<button type="button" data-act="g-tab" data-tab="story" class="runlink">${sign('turn')}<span>${ui.fight ? 'К бою' : 'К шагу сцены'}</span></button>`;
