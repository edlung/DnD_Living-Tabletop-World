import { gridOf } from '../dm/fight-state.ts';
import { anyone, placeName, type Campaign, type Hero } from '../data.ts';
import { h, paragraphs, raw, type Html } from '../html.ts';
import { CONDITIONS } from '../fight/conditions.ts';
import type { Cell } from '../fight/rules.ts';
import type { FightState, TvView } from '../link.ts';
import { evening } from '../words.ts';
import { classLine } from '../player/subclass.ts';
import { TOLD_MARKS } from '../dm/told.ts';
import { handoutPages } from '../handout-pages.ts';

/**
 * What the TV draws for each kind of moment the DM sends (docs/OFFLINE_TABLE_PLAN.md §3): only
 * pictures and the words the table may see. Never the DM's text, a difficulty or a hit point.
 */
const art = (src: string | undefined, extra = ''): Html =>
  src ? h`<img class="tv-art ${extra}" src="${src}" alt="" decoding="async" />` : raw('');

function caption(title: string, sub: string): Html {
  return h`<div class="tv-caption"><span class="tv-caption-sub">${sub}</span><span class="tv-caption-title">${title}</span></div>`;
}

/** What the DM's board draws over the map (ADR 0078 §1, §6); the TV gets none of it. */
export interface BoardMarks {
  /** Squares the chosen figure can move to, and squares its attack reaches. */
  readonly move?: readonly Cell[];
  readonly reach?: readonly Cell[];
  /** Figures that can be picked as the target now. */
  readonly targets?: readonly string[];
  readonly picked?: string | null;
}

/**
 * A figure's name for a small label the sofa can read: the first word, with its number when the
 * book has several of a kind («Бран», «Гоблин 2»). The full name was cut to «Бран Кам…» in type
 * of 10 px, and the figures on the map had none (playtest 2026-12-09, finding 18).
 */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : '';
  return `${words[0] ?? ''}${/^\d+$/.test(last) ? ` ${last}` : ''}`;
}

const cellStyle = (c: Cell, w: number, hgt: number) =>
  `left:${((c.x / w) * 100).toFixed(3)}%;top:${((c.y / hgt) * 100).toFixed(3)}%;width:${(100 / w).toFixed(3)}%;height:${(100 / hgt).toFixed(3)}%`;

export function fightBoard(
  campaign: Campaign,
  fight: FightState,
  interactive: boolean,
  marks: BoardMarks = {},
): Html {
  const encounter = campaign.encounters.find((e) => e.key === fight.encounter);
  if (!encounter) return raw('');
  const [w, hgt] = gridOf(encounter);
  const targets = new Set(marks.targets ?? []);
  const tokens = fight.fighters.map((f, index) => {
    const left = ((f.x + 0.5) / w) * 100;
    const top = ((f.y + 0.5) / hgt) * 100;
    const down = f.hp !== null && f.hp <= 0;
    const hurt = !down && f.hp !== null && f.maxHp !== null && f.hp <= f.maxHp / 2;
    const conditions = f.conditions ?? [];
    const state = [
      `side-${f.side}`,
      index === fight.turn ? 'is-turn' : '',
      down ? 'is-down' : '',
      hurt ? 'is-hurt' : '',
      targets.has(f.id) ? 'is-target' : '',
      marks.picked === f.id ? 'is-picked' : '',
      f.concentrating ? 'is-concentrating' : '',
    ].join(' ');
    // The DM sees a foe's hit points as a bar; the TV only the hurt and fallen look.
    const bar =
      interactive && f.hp !== null && f.maxHp
        ? h`<i class="token-bar" style="--hp:${Math.max(0, Math.min(1, f.hp / f.maxHp)).toFixed(3)}"></i>`
        : '';
    // A name by the board's side edge is laid inward, not cut by it.
    const edge = interactive ? '' : f.x < 1 ? 'at-left' : f.x >= w - 1 ? 'at-right' : '';
    const tag = conditions[0]
      ? h`<b class="token-tag">${CONDITIONS[conditions[0].id].name}${conditions.length > 1 ? ` +${String(conditions.length - 1)}` : ''}</b>`
      : '';
    return h`<button type="button" class="token ${state}" style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;--cells:${w}" data-token="${f.id}" ${interactive ? '' : raw('tabindex="-1"')} aria-label="${f.name}${conditions.length ? `: ${conditions.map((c) => CONDITIONS[c.id].name).join(', ')}` : ''}">
      ${f.img ? h`<img src="${f.img}" alt="" draggable="false" />` : h`<span>${f.name.slice(0, 1)}</span>`}${bar}
    </button>${tag || !interactive ? h`<span class="token-label ${edge}" style="left:${left.toFixed(2)}%;top:${(((f.y + 1) / hgt) * 100).toFixed(2)}%">${interactive ? '' : h`<b class="token-name">${shortName(f.name)}</b>`}${tag}</span>` : ''}`;
  });
  // Difficult ground and cover: drawn on a plain battlefield; on a painted map only for the DM.
  const ground =
    !encounter.map || interactive
      ? h`${(encounter.battlefield.difficult ?? []).map((c) => h`<i class="board-mark is-difficult" style="${cellStyle(c, w, hgt)}"></i>`)}${(encounter.battlefield.cover ?? []).map((c) => h`<i class="board-mark is-cover is-${c.level}" style="${cellStyle(c, w, hgt)}"></i>`)}`
      : raw('');
  const overlay = h`${(marks.move ?? []).map((c) => h`<i class="board-cell is-move" style="${cellStyle(c, w, hgt)}"></i>`)}${(marks.reach ?? []).map((c) => h`<i class="board-cell is-reach" style="${cellStyle(c, w, hgt)}"></i>`)}`;
  return h`<div class="board ${encounter.map ? '' : 'is-plain'} ${encounter.map && interactive ? 'is-marked' : ''}" style="--gw:${w};--gh:${hgt};aspect-ratio:${w}/${hgt}">
    ${encounter.map ? h`<img class="board-map" src="${encounter.map.src}" alt="" draggable="false" />` : ''}${ground}
    <div class="board-grid" style="background-size:${(100 / w).toFixed(4)}% ${(100 / hgt).toFixed(4)}%"></div>
    ${overlay}${tokens}
  </div>`;
}

function order(fight: FightState): Html {
  return h`<ol class="tv-order">${fight.fighters.map((f, index) => {
    const down = f.hp !== null && f.hp <= 0;
    return h`<li class="${index === fight.turn ? 'is-turn' : ''} side-${f.side} ${down ? 'is-down' : ''}">
      ${f.img ? h`<img src="${f.img}" alt="" />` : h`<span class="tv-order-letter">${f.name.slice(0, 1)}</span>`}
      <span class="tv-order-name">${shortName(f.name)}</span></li>`;
  })}</ol>`;
}

const heroLine = (hero: Hero): string => classLine(hero.sheet);

export function renderView(campaign: Campaign, view: TvView): Html {
  switch (view.kind) {
    case 'black':
      return h`<div class="tv-layer tv-black"></div>`;
    case 'cover':
      return h`<div class="tv-layer tv-cover">${art(campaign.cover?.src, 'drift')}<div class="tv-shade"></div>
        <div class="tv-cover-title"><span class="tv-eyebrow">${campaign.world.worldName ?? ''}</span><h1>${campaign.title}</h1></div></div>`;
    case 'title': {
      const chapter = campaign.chapters.find((c) => c.number === view.chapter);
      const place = chapter ? campaign.places[chapter.place] : undefined;
      return h`<div class="tv-layer tv-title">${art(place?.img?.src, 'drift')}<div class="tv-shade deep"></div>
        <div class="tv-title-block"><span class="tv-eyebrow">${evening(view.chapter)}</span><h1>${chapter?.title ?? ''}</h1>
        <span class="tv-rule"></span><span class="tv-title-place">${place?.name ?? ''}</span></div></div>`;
    }
    case 'scene': {
      const place = campaign.places[view.place];
      return h`<div class="tv-layer tv-scene">${art(place?.img?.src, 'drift')}<div class="tv-shade low"></div>
        ${caption(place?.name ?? '', campaign.world.worldName ?? campaign.title)}</div>`;
    }
    case 'portrait': {
      const who = anyone(campaign, view.person);
      const src = who?.img?.src ?? who?.mini?.src;
      const hero = campaign.heroes.find((x) => x.key === view.person);
      return h`<div class="tv-layer tv-portrait">${art(src, 'blurred')}<div class="tv-shade side"></div>
        <figure class="tv-portrait-figure">${art(src, 'portrait')}</figure>
        <div class="tv-portrait-name"><span class="tv-eyebrow">${hero ? heroLine(hero) : 'Встреча'}</span><h1>${who?.name ?? ''}</h1></div></div>`;
    }
    case 'item': {
      const item = campaign.items[view.item];
      return h`<div class="tv-layer tv-item"><div class="tv-velvet"></div>
        <figure class="tv-item-figure">${art(item?.img?.src, 'item')}</figure>
        <div class="tv-item-name"><span class="tv-eyebrow">Находка</span><h1>${item?.name ?? ''}</h1></div></div>`;
    }
    case 'map': {
      const map = campaign.worldMap;
      if (!map) return h`<div class="tv-layer tv-black"></div>`;
      const pins = map.pins.map((pin) => {
        const here = pin.place === view.here;
        return h`<span class="pin ${here ? 'is-here' : ''}" style="left:${(pin.x * 100).toFixed(2)}%;top:${(pin.y * 100).toFixed(2)}%">
          <i></i>${here ? h`<b>${placeName(campaign, pin.place)}</b>` : ''}</span>`;
      });
      return h`<div class="tv-layer tv-map"><div class="tv-velvet"></div>
        <div class="tv-map-frame"><img src="${map.src}" alt="" />${pins}</div>
        ${caption('Карта', campaign.world.worldName ?? campaign.title)}</div>`;
    }
    case 'handout': {
      const handout = campaign.handouts.find((x) => x.key === view.handout);
      // Upright type the sofa can read; a long handout goes page by page (finding 18).
      const pages = handoutPages(handout?.text);
      const page = Math.min(view.page ?? 0, pages.length - 1);
      return h`<div class="tv-layer tv-handout"><div class="tv-velvet"></div>
        <article class="tv-paper"><h2>${handout?.title ?? ''}</h2><div class="tv-paper-text">${paragraphs(pages[page])}</div>
        ${pages.length > 1 ? h`<p class="tv-paper-page">${page + 1} / ${pages.length}</p>` : ''}</article></div>`;
    }
    case 'told': {
      const place = view.place ? campaign.places[view.place] : undefined;
      return h`<div class="tv-layer tv-told">${art(place?.img?.src ?? campaign.cover?.src, 'drift')}<div class="tv-shade deep"></div>
        <div class="tv-told-block ${view.lines.length > 4 ? 'is-many' : ''}"><span class="tv-eyebrow">${TOLD_MARKS[view.mark]}</span><h1>${view.title}</h1><span class="tv-rule"></span>
        <ul>${view.lines.map((line) => {
          const at = line.indexOf(': ');
          return at < 0
            ? h`<li>${line}</li>`
            : h`<li><b>${line.slice(0, at)}</b>${line.slice(at + 1)}</li>`;
        })}</ul></div></div>`;
    }
    case 'fight': {
      const encounter = campaign.encounters.find((e) => e.key === view.fight.encounter);
      return h`<div class="tv-layer tv-fight ${view.fight.event ? 'has-event' : ''}"><div class="tv-velvet"></div>
        <div class="tv-fight-head"><span class="tv-eyebrow">Бой · раунд ${view.fight.round}</span><h2>${encounter?.title ?? ''}</h2></div>
        ${order(view.fight)}
        <div class="tv-board-wrap">${fightBoard(campaign, view.fight, false)}</div>
        ${view.fight.event ? h`<p class="tv-fight-event">${view.fight.event}</p>` : ''}</div>`;
    }
  }
}

/** A few words for the DM's monitor: what the table sees now. */
export function viewLabel(campaign: Campaign, view: TvView): string {
  switch (view.kind) {
    case 'black':
      return 'Экран погашен';
    case 'cover':
      return 'Заставка кампании';
    case 'title':
      return `${evening(view.chapter)}: заголовок`;
    case 'scene':
      return placeName(campaign, view.place);
    case 'portrait':
      return anyone(campaign, view.person)?.name ?? 'Портрет';
    case 'item':
      return campaign.items[view.item]?.name ?? 'Находка';
    case 'map':
      return 'Карта мира';
    case 'handout':
      return campaign.handouts.find((x) => x.key === view.handout)?.title ?? 'Раздатка';
    case 'told':
      return TOLD_MARKS[view.mark];
    case 'fight':
      return `Бой, раунд ${String(view.fight.round)}`;
  }
}

/**
 * A handout's page that still runs past its paper is set a little smaller: the pages are cut by an
 * estimate of rows (`handout-pages.ts`), and a row of long words can break sooner than counted.
 */
export function fitPaper(layer: HTMLElement): void {
  const paper = layer.querySelector<HTMLElement>('.tv-paper');
  if (!paper) return;
  for (let fit = 0.94; paper.scrollHeight > paper.clientHeight + 1 && fit > 0.7; fit -= 0.06)
    paper.style.setProperty('--fit', fit.toFixed(2));
}
