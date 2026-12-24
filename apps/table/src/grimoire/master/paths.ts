import { figureName } from '../../short-names.ts';
import type { Campaign, Hero } from '../../data.ts';
import { bindGrowthBook, type GrowthBook } from '../../dm/growth-book.ts';
import { pathSide, whereWritten } from '../../dm/growth-page.ts';
import type { Toast } from '../../dm/toast.ts';
import { h, raw, type Html } from '../../html.ts';
import { chosenPath } from '../../growth/rows.ts';
import { rowsOf } from '../../growth/store.ts';
import { pathMarkup, stepsMarkup } from '../../growth/view.ts';
import { heroState } from '../../growth/words.ts';
import { face, ink, pageHead } from '../kit.ts';
import type { Desk } from './desk.ts';
import type { Spread } from './leaves.ts';

/**
 * A hero's path in the grimoire (ADR 0114): on the left the road the player has on the phone, to be
 * written down here as well; on the right what only the master reads. The records, the slips and
 * what goes to the phones are `dm/growth-book.ts`.
 */
const openHero = ({ campaign, ui }: Desk): Hero | undefined =>
  campaign.heroes.find((x) => x.key === ui.hero) ?? campaign.heroes[0];

/** On the hero's page: how the path stands, and the way to it. */
export function pathLink(campaign: Campaign, hero: Hero): Html {
  const growth = campaign.growth;
  if (!growth?.heroes[hero.key]) return raw('');
  const row = rowsOf(campaign).heroes[hero.key];
  const path = chosenPath(growth, hero.key, row);
  const state = heroState(row).toLowerCase();
  return h`${ink({ act: 'growth', data: { g: 'open', hero: hero.key } }, `Путь героя: ${path ? `${path.title}, ` : ''}${state}`, { mark: 'steps', key: 'path' })}`;
}

export function paths(desk: Desk): Spread {
  const { campaign, look } = desk;
  const hero = openHero(desk);
  const { growth } = campaign;
  if (!hero || !growth) return { left: raw(''), right: raw('') };
  const rows = rowsOf(campaign);
  const row = rows.heroes[hero.key];
  return {
    left: h`<div class="card growth" data-k="path-${hero.key}">${pageHead(`${figureName(hero.name)}: путь`, 'То же самое игрок видит у себя на телефоне.')}
      <ul class="path-who" aria-label="Чей путь">${campaign.heroes.map((x) => h`<li data-k="${x.key}"><button type="button" data-act="growth" data-g="open" data-hero="${x.key}" aria-pressed="${String(x === hero)}" aria-label="${x.name}" title="${x.name}">${face(look.face(x.key))}</button></li>`)}</ul>
      <div class="how" data-growth-part="page:${hero.key}">${stepsMarkup(row)}${pathMarkup({ campaign, growth, rows, hero: hero.key, where: (page) => whereWritten(campaign, page) })}
      <p class="soft">Путь не меняет уровень и броски. Приём один на всё приключение, и только с вашего согласия.</p>
      <p class="words">${ink({ act: 'g-hero', data: { key: hero.key } }, 'К листу героя', { mark: 'turn' })}</p></div></div>`,
    right: h`<div class="card growth" data-k="path-r-${hero.key}">${pageHead('Только для вас', 'Где этот путь может сыграть.')}<div class="how growth-side" data-growth-part="side:${hero.key}">${pathSide(campaign, hero.key)}</div></div>`,
  };
}

/** The presses of a path and the records that come from the phones. */
export const bindPaths = (
  root: HTMLElement,
  { campaign, leaves }: Desk,
  toast: Toast,
  drawn: () => void,
  go: (index: number) => void,
): GrowthBook => bindGrowthBook({ dm: root, campaign, leaves, toast, drawn, go });
