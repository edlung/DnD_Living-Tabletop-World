import type { Campaign, Item } from '../../data.ts';
import { figureName } from '../../short-names.ts';
import { hitPointsCell } from '../../dm/hero-health.ts';
import { allFights, fightOf, isOwnFight } from '../../dm/own-fight.ts';
import { seatOf } from '../../dm/phones.ts';
import { defeatFork } from '../../dm/forks.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { current } from '../../link.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { plural } from '../../words.ts';
import { face, ink, pageHead, picture, pressing, seal, sign, word } from '../kit.ts';
import { brawlCard } from './brawl.ts';
import { checkCard } from './check.ts';
import { chapterAt, leafAt, placeAt, type Desk, type Tool } from './desk.ts';
import { plate } from './plate.ts';
import { chapterOf, pageOf } from './script.ts';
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
      on: ui.tool === tool && ui.tab === 'story',
      off: tool === 'fight' && ui.fight !== null,
      key: tool,
    }),
  )}</div>`;
}

/** The fights: this scene's first, then the evening's, then every other one of the book. */
function fights(desk: Desk): Html {
  const { campaign } = desk;
  const here = pageOf(campaign, leafAt(desk))?.encounters ?? [];
  const tonight = chapterOf(campaign, chapterAt(desk))?.encounters ?? [];
  const near = allFights(campaign).filter(
    (e) => isOwnFight(e.key) || here.includes(e.key) || tonight.includes(e.key),
  );
  const others = campaign.encounters.filter((e) => !near.includes(e));
  const [first] = near;
  const open = fightOf(campaign, desk.ui.draft?.from) ?? first;
  const row = (list: typeof near) =>
    h`<ul class="plates fields">${list.map(
      (e) =>
        h`<li data-k="f-${e.key}"><button type="button" class="${e === open ? 'on' : ''}" aria-pressed="${String(e === open)}" ${pressing({ act: 'g-war-look', data: { key: e.key } })}>${picture(e.map?.thumb ?? e.map?.src ?? desk.look.place(e.location))}<span>${e.title}</span></button></li>`,
    )}</ul>`;
  if (!open)
    return h`<div class="card" data-k="war-none">${pageHead('Бой', 'В этом вечере боя нет.')}<div class="how">
      ${brawlCard(desk)}${others.length ? h`<details data-k="war-others"><summary>Бои других вечеров</summary>${row(others)}</details>` : picture(desk.look.margin('g-hare'), 'margin1')}</div></div>`;
  const foes = Object.values(open.foes);
  return h`<div class="card" data-k="war-card">${pageHead(open.title, `${campaign.places[open.location]?.name ?? ''}. ${String(foes.length)} ${plural(foes.length, 'противник', 'противника', 'противников')}`)}
    ${warCard(desk, open)}
    <div class="how">${defeatFork(campaign, open.key)}
      ${near.length > 1 ? row(near) : ''}<details data-k="war-own"><summary>Бой не по книге</summary>${brawlCard(desk)}</details>${others.length ? h`<details data-k="war-others"><summary>Бои других вечеров</summary>${row(others)}</details>` : ''}</div></div>`;
}

function rest(desk: Desk): Html {
  const { campaign, look } = desk;
  const camp = look.camp();
  const place = placeAt(desk);
  const src = look.plate(camp ?? undefined) ?? (place ? look.place(place) : null);
  const view = current(campaign.id)?.view;
  const lies = camp !== null && view?.kind === 'scene' && view.plate === camp;
  return h`<div class="card" data-k="rest"><figure class="night">${picture(src)}<figcaption><h2>Привал</h2><p>Час у огня вернёт часть хитов и умения. Ночь вернёт всё.</p></figcaption></figure>
    <div class="how"><div class="do1 two-ways">${seal({ act: 'g-rest', data: { long: 0 } }, 'Час у огня', 'camp', { big: true, key: 'short' })}${seal({ act: 'g-rest', data: { long: 1 } }, 'До утра', 'candle', { big: true, key: 'long' })}</div>
    ${lies ? ink({ act: 'g-goon' }, 'Идём дальше: вернуть на стол сцену', { mark: 'candle', extra: 'main' }) : ''}
    <ul class="resting">${campaign.heroes.map((hero) => h`<li data-k="${hero.key}">${face(look.face(hero.key))}<b>${figureName(hero.name)}</b><small>${hitPointsCell(campaign, hero)}</small></li>`)}</ul>
    <p class="soft">${relayAvailable() ? 'На телефонах появится «Мастер объявил отдых», и каждый отдохнёт на своём листе.' : 'Скажите игрокам вслух: каждый отдыхает на своём листе.'}</p></div></div>`;
}

/** The painted things of the story that no hero carries: the table can look at them (ADR 0129). */
function storyThings(campaign: Campaign): readonly Item[] {
  const carried = new Set(
    (campaign.roster ?? campaign.heroes).flatMap((hero) => hero.items.map((item) => item.key)),
  );
  return Object.values(campaign.items).filter((item) => item.img && !carried.has(item.key));
}

function give(desk: Desk): Html {
  const { campaign, ui } = desk;
  const things = storyThings(campaign);
  const thing = things.find((x) => x.key === ui.gift);
  const wares = things.length
    ? h`<p class="words">${things.map((x) => word({ act: 'g-gift', data: { key: x.key } }, x.name, x === thing))}</p>`
    : raw('');
  const chapter = chapterOf(campaign, chapterAt(desk));
  const near = campaign.handouts.filter((x) => chapter?.handouts.includes(x.key));
  const others = campaign.handouts.filter((x) => !near.includes(x));
  const open = campaign.handouts.find((x) => x.key === ui.gift) ?? near[0] ?? campaign.handouts[0];
  const row = (list: typeof near) =>
    h`<p class="words">${list.map((x) => word({ act: 'g-gift', data: { key: x.key } }, x.title, x === open))}</p>`;
  if (thing?.img)
    return h`<div class="card" data-k="give-thing">${pageHead('Вручить', 'Вещи этой истории. Кому досталась, решает стол.')}${wares}
      ${plate(desk, thing.img.src, thing.name, { kind: 'item', item: thing.key }, true)}
      <div class="how"><p class="say">${thing.description}</p>
      ${open ? h`<p class="words">${ink({ act: 'g-gift', data: { key: open.key } }, 'К запискам этого вечера', { mark: 'letter' })}</p>` : ''}</div></div>`;
  if (!open)
    return h`<div class="card" data-k="give-none">${pageHead('Вручить', 'В этой книге нет записок.')}</div>`;
  return h`<div class="card" data-k="give">${pageHead('Вручить', 'Записки и письма этого вечера.')}${row(near.length ? near : [open])}
    <div class="how"><article class="note">${open.title ? h`<h3>${open.title}</h3>` : ''}${paragraphs(open.text)}</article>
    <div class="do1">${seal({ act: 'cast', data: { view: JSON.stringify({ kind: 'handout', handout: open.key }) } }, 'Положить на стол', 'letter', { big: true, key: 'lay' })}</div>
    ${
      relayAvailable()
        ? h`<p><b>Или отдать одному, на телефон:</b></p><p class="words">${campaign.heroes.map(
            (hero) =>
              ink(
                { act: 'g-hand', data: { hero: hero.key, key: open.key } },
                `${figureName(hero.name)}${seatOf(campaign.id, hero.key) ? '' : ', не на связи'}`,
                { mark: 'letter' },
              ),
          )}</p>`
        : raw('')
    }
    ${relayAvailable() ? h`<details data-k="give-own"><summary>Своё: вещь, монеты или тайная записка</summary><p class="words">${campaign.heroes.map((hero) => ink({ act: 'hero-hand', data: { hero: hero.key } }, figureName(hero.name), { mark: 'letter', key: `own-${hero.key}` }))}</p></details>` : ''}
    ${others.length ? h`<details data-k="give-others"><summary>Записки других вечеров</summary>${row(others)}</details>` : ''}
    ${things.length ? h`<details data-k="give-things"><summary>Вещи этой истории</summary>${wares}</details>` : ''}</div></div>`;
}

export function toolCard(desk: Desk, tool: Tool): Html {
  if (tool === 'check') return checkCard(desk, { from: '', ways: [], text: '' });
  if (tool === 'fight') return fights(desk);
  return tool === 'rest' ? rest(desk) : give(desk);
}

/** The way back from a deed's page to the step of the scene. */
export const backToStep = (): Html =>
  h`<button type="button" data-act="g-tool" data-tool="" class="runlink">${sign('turn')}<span>К шагу сцены</span></button>`;
