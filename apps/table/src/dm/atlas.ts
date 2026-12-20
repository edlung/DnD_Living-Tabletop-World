import qrcode from 'qrcode-generator';

import type { Campaign, Hero } from '../data.ts';
import { esc, h, icon, paragraphs, raw, type Html } from '../html.ts';
import { abilityMod, initiative, level, passivePerception } from '../sheet.ts';
import { ABILITIES, ABILITY, signed } from '../words.ts';
import { classLine } from '../player/subclass.ts';
import { castButton, personCard, readAloud } from './cards.ts';
import { canHand } from './hand-ui.ts';
import { copyLine, hitPointsCell } from './hero-copies.ts';
import { seatLine } from './phones.ts';
import type { SpreadView } from './leaves.ts';
import { heroAddress, nativeApp } from '../native.ts';
import { buildToLink, chosenBuild, hasMagic } from '../hero-class.ts';
import { classButton } from './hero-class-ui.ts';
import { pathLine } from './growth-page.ts';
import { groupOf } from '../groups.ts';
import { nameToLink } from '../hero-names.ts';
import { relayAvailable } from '../remote/relay.ts';
import { tableRoom, withRoom } from '../remote/room.ts';

/** The world, the people and the heroes: the parts of the book the DM reaches for in play. */
export function worldSpread(campaign: Campaign, here: string | null): SpreadView {
  const places = Object.values(campaign.places).filter((p) => p.img);
  const map = campaign.worldMap;
  return {
    head: 'Мир',
    left: h`<span class="eyebrow">Мир</span><h2 class="page-title">${campaign.world.worldName ?? campaign.title}</h2>
      ${readAloud(campaign.world.opening, 'Прочтите вслух, когда стол впервые видит мир')}
      <ul class="places">${places.map(
        (place) => h`<li class="place">
          <img src="${place.img?.thumb ?? place.img?.src ?? ''}" alt="" loading="lazy" />
          <div><h4>${place.name}</h4><p>${place.description}</p></div>
          ${castButton({ kind: 'scene', place: place.key }, '', 'is-small', place.name)}
        </li>`,
      )}</ul>`,
    right: map
      ? h`<div class="stack"><figure class="world-map">
          <img src="${map.src}" alt="Карта мира без подписей" />
          ${map.pins.map((pin) => {
            const name = campaign.places[pin.place]?.name ?? pin.place;
            return h`<button type="button" class="map-pin ${pin.place === here ? 'is-here' : ''} ${pin.x > 0.62 ? 'is-west' : ''}" style="left:${(pin.x * 100).toFixed(2)}%;top:${(pin.y * 100).toFixed(2)}%" data-act="cast" data-view="${JSON.stringify({ kind: 'scene', place: pin.place })}" title="${name}: на ТВ"><i></i><span>${name}</span></button>`;
          })}
        </figure>
        <div class="cast-row">${castButton({ kind: 'map', here }, 'Карта на ТВ', 'is-wide')}</div>
        <p class="muted">Метки — только в книге: на телевизоре карта без подписей, кроме места, где сейчас отряд.</p></div>`
      : raw(''),
  };
}

export function peopleSpread(campaign: Campaign, index: number): SpreadView {
  const [a, b] = [campaign.people[index], campaign.people[index + 1]];
  return {
    head: 'Люди',
    left: a ? personCard(a, false) : raw(''),
    right: b
      ? personCard(b, false)
      : h`<div class="blank-page"><p>Страница для заметок о людях, которых стол придумал сам.</p></div>`,
  };
}

/**
 * The address a player's phone opens: this app with the hero's whole sheet in it (offline Stage
 * 1260), so the phone needs neither a network nor the book. A pack made before the codes opens the
 * hero by name in the phone's own copy of the book.
 */
export function heroLink(campaign: Campaign, hero: Hero): string {
  // The code carries the campaign's sheet; a table that has levelled up adds its level (`.5`).
  const at = level(hero.sheet);
  // A name the table gave rides after the level (`.3.<name>`, offline Stage 1490).
  const named = hero.bookName !== undefined && hero.bookName !== hero.name;
  // Last, the book's group of players (`.3.<name>.2`, offline Stage 1600): an empty part is skipped.
  const group = groupOf(campaign.id);
  // Last of all, the class the table chose (`.3..2.bard-minstrel`, offline Stage 1680).
  const build = chosenBuild(campaign.id, hero.key);
  const parts = [
    named || at > (hero.baseLevel ?? at) ? String(at) : '',
    named ? nameToLink(hero.name) : '',
    group ? String(group) : '',
    build ? buildToLink(build, hasMagic(campaign)) : '',
  ];
  while (parts.length && !parts[parts.length - 1]) parts.pop();
  const suffix = hero.code ? parts.map((part) => `.${part}`).join('') : '';
  const fragment = hero.code ? `hero-${hero.code}${suffix}` : `player-${campaign.id}-${hero.key}`;
  // The table's room rides along (ADR 0077): the card sends its rolls to this book's TV.
  return heroAddress(relayAvailable() ? withRoom(fragment, tableRoom(campaign.id)) : fragment);
}

export function qr(text: string, label: string): Html {
  // A sheet makes a long code: the lowest error correction keeps its squares large enough.
  const code = qrcode(0, text.length > 600 ? 'L' : 'M');
  code.addData(text, 'Byte');
  code.make();
  const count = code.getModuleCount();
  const quiet = 4;
  let path = '';
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (code.isDark(row, column))
        path += `M${String(column + quiet)} ${String(row + quiet)}h1v1h-1z`;
    }
  }
  const size = count + 2 * quiet;
  return raw(
    `<svg class="qr" viewBox="0 0 ${String(size)} ${String(size)}" role="img" aria-label="${esc(label)}" data-link="${esc(text)}" shape-rendering="crispEdges"><rect width="${String(size)}" height="${String(size)}" fill="#fff"/><path d="${path}" fill="#111"/></svg>`,
  );
}

function heroPage(campaign: Campaign, hero: Hero | undefined): Html {
  if (!hero)
    return h`<div class="blank-page"><p>Место для героя, которого игрок принесёт сам.</p></div>`;
  const s = hero.sheet;
  const classes = classLine(s);
  return h`<article class="hero-page">
    <header class="person-head">
      ${hero.img ? h`<button type="button" class="face-code" data-act="qr-big" data-name="${hero.name}" aria-label="Показать код героя ${hero.name} крупно" title="Код героя крупно — показать игроку"><img class="person-face" src="${hero.img.thumb ?? hero.img.src}" alt="" /><i>${icon('code')}</i></button>` : ''}
      <div><span class="eyebrow">${classes}</span><h3>${hero.name}</h3>
      <div class="person-casts"><button type="button" class="cast code-open" data-act="qr-big" data-name="${hero.name}" title="Код героя во весь экран: игрок наводит камеру телефона">${icon('code')}<span>Код игроку</span></button>${castButton({ kind: 'portrait', person: hero.key }, 'Представить на ТВ')}<button type="button" class="cast is-quiet name-edit" data-act="hero-rename" data-hero="${hero.key}" aria-label="Имя героя: изменить" title="Дать герою имя, которое выбрал игрок">${icon('pen')}<span>Имя</span></button>${raw(classButton(hero.key))}${canHand() ? h`<button type="button" class="cast is-quiet hand-open" data-act="hero-hand" data-hero="${hero.key}" title="Находка, монеты, записка или раздатка — на телефон игрока">${icon('scroll')}<span>Передать</span></button>` : ''}</div></div>
    </header>
    <div class="hero-stats">
      <span><b>${s.armorClass}</b>КД</span>${hitPointsCell(campaign, hero)}
      <span><b>${s.speedFt}</b>футов</span><span><b>${signed(initiative(s))}</b>иниц.</span>
      <span><b>${passivePerception(s)}</b>пасс. вним.</span>
    </div>
    <div class="hero-abilities">${ABILITIES.map((a) => h`<span><small>${ABILITY[a].short}</small><b>${signed(abilityMod(s, a))}</b></span>`)}</div>
    <div data-growth-part="line:${hero.key}">${pathLine(campaign, hero.key)}</div>
    <div class="hero-text">${paragraphs(hero.description)}</div>
    <div class="handoff">
      <button type="button" class="qr-open" data-act="qr-big" data-name="${hero.name}" aria-label="Показать код героя ${hero.name} крупно">${qr(heroLink(campaign, hero), `QR-код героя ${hero.name}`)}<span>Показать крупно</span></button>
      <div><h4>Отдать игроку</h4><p>Игрок наводит камеру телефона на код — откроется карточка героя в стиле кампании, с кубиками${nativeApp() ? ' (в приложении LTW Player)' : ''}. Код несёт весь лист героя: телефону не нужны ни сеть, ни эта книга.${relayAvailable() ? ' Если у стола есть интернет, броски с телефона появятся на телевизоре.' : ''}</p>
      <a class="cast is-wide is-quiet" href="#${relayAvailable() ? withRoom(`player-${campaign.id}-${hero.key}`, tableRoom(campaign.id)) : `player-${campaign.id}-${hero.key}`}">${icon('people')}<span>Открыть экран игрока</span></a>
      <a class="cast is-wide is-quiet print-link" href="#print-${campaign.id}">${icon('scroll')}<span>Напечатать лист героя</span></a></div>
    </div>
    ${seatLine(campaign.id, hero.key)}
    ${copyLine(campaign, hero)}
  </article>`;
}

export function heroesSpread(campaign: Campaign, index: number): SpreadView {
  return {
    head: 'Герои',
    left: heroPage(campaign, campaign.heroes[index]),
    right: heroPage(campaign, campaign.heroes[index + 1]),
  };
}
