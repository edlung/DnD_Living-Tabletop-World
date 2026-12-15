import type { Campaign, Hero } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { rowsOf } from '../growth/store.ts';
import {
  pairKey,
  type GrowthPath,
  type HeroRow,
  type Memo,
  type Pact,
  type PactRow,
} from '../growth/types.ts';
import { quoted, shortName } from '../growth/words.ts';

/**
 * A hero's path on paper (ADR 0114): a page beside the hero's sheet for a player without a phone —
 * the two roads with their deeds, techniques and what stays, and a line of the table's own words
 * for each step; under them the words given to the companions at the table. What the book holds
 * already is printed in its place. Only what the player's card says: the DM's scenes are not here.
 */
const lines = (n: number): Html =>
  raw(Array.from({ length: n }, () => '<span class="pp-line" aria-hidden="true"></span>').join(''));

/** A step with its box: ticked and written down, or lines for a pencil. */
const step = (label: string, words: string, memo: Memo | undefined, room: number): Html =>
  h`<div class="pp-step"><p><span class="box${memo ? ' is-ticked' : ''}" aria-hidden="true"></span><b>${label}</b> ${words}</p>
    ${memo ? h`<p class="pp-memo">${memo.text}</p>` : lines(room)}</div>`;

function road(path: GrowthPath, row: HeroRow | undefined): Html {
  const taken = row?.chosen === path.key;
  return h`<article class="pp-road">
    <h3>${path.title}${taken ? h` <small>путь выбран</small>` : ''}</h3>
    ${step('Поступок.', path.deed, row?.deeds?.[path.key], 2)}
    ${step(`Приём ${quoted(path.skill)}.`, path.effect, taken ? row.used : undefined, 2)}
    ${step('Наследие.', path.gift, taken ? row.gift : undefined, 2)}
    <p class="pp-echo"><b>Останется навсегда.</b> ${path.echo}</p>
  </article>`;
}

interface Word {
  readonly other: Hero;
  readonly pact: Pact;
  readonly row: PactRow | undefined;
}

/**
 * What stands under the two roads on one A4 page: three companions at most, and only while the
 * tallest road and the tallest word together leave the page its foot — counted in printed lines of
 * `road` and `word` characters. Otherwise the words have a page of their own.
 */
const BESIDE = { companions: 3, lines: 33, road: 60, word: 38 } as const;

const size = (...texts: readonly string[]): number =>
  texts.reduce((sum, text) => sum + text.length, 0);

function fitBeside(paths: readonly GrowthPath[], words: readonly Word[]): boolean {
  const road = Math.max(
    ...paths.map((p) => size(p.title, p.deed, p.skill, p.effect, p.gift, p.echo)),
  );
  const word = Math.max(
    0,
    ...words.map(
      ({ pact: { mended, ...kept } }) =>
        size(kept.title, kept.ask, kept.trial, kept.effect) +
        size(mended.title, mended.trial, mended.effect),
    ),
  );
  return (
    words.length <= BESIDE.companions && road / BESIDE.road + word / BESIDE.word <= BESIDE.lines
  );
}

/**
 * A page of words: two columns, and a fifth companion alone in the last row takes both of them.
 * `wide` is how many characters a printed line of a word holds, `lines` — how many lines of the
 * tallest words of each row leave the page its two pencil lines; longer texts leave one.
 */
const PAGE = { wide: 62, lines: 47 } as const;

function pencilLines(words: readonly Word[]): number {
  const printed = words.map(({ pact: { mended, ...kept } }) =>
    [
      size('Уговор. ', kept.ask),
      size('Слово сдержали. ', kept.trial),
      size('Общий ход «». ', kept.title, kept.effect),
      size('Сорвалось, но исправили. ', mended.trial),
      size('Тогда общий ход «». ', mended.title, mended.effect),
    ].reduce((sum, characters) => sum + Math.ceil(characters / PAGE.wide), 0),
  );
  const rows = printed
    .filter((_, i) => i % 2 === 0)
    .map((n, i) => {
      const beside = printed[2 * i + 1];
      return beside === undefined ? Math.ceil(n / 2) : Math.max(n, beside);
    });
  return rows.length > 2 && rows.reduce((sum, n) => sum + n, 0) > PAGE.lines ? 1 : 2;
}

/** The words to the companions: a line for what was promised, boxes for how it went. */
const wordsOf = (campaign: Campaign, words: readonly Word[]): Html =>
  h`<h3>Уговоры <small>слово, которое держат вдвоём; за него у пары один общий ход на всё приключение</small></h3>
    <div class="pp-words">${words.map(
      ({ other, pact, row }) => h`<article class="pp-word">
        <h4>${shortName(campaign, other.key)}</h4>
        ${step('Уговор.', pact.ask, row?.pact, pencilLines(words))}
        ${step('Слово сдержали.', pact.trial, row?.strain ? undefined : row?.kept, 0)}
        <p><b>Общий ход ${quoted(pact.title)}.</b> ${pact.effect}</p>
        ${step('Сорвалось, но исправили.', pact.mended.trial, row?.strain && row.kept, 0)}
        <p><b>Тогда общий ход ${quoted(pact.mended.title)}.</b> ${pact.mended.effect}</p>
      </article>`,
    )}</div>`;

export function pathSheet(campaign: Campaign, hero: Hero): Html {
  const growth = campaign.growth;
  const own = growth?.heroes[hero.key];
  if (!growth || !own) return raw('');
  const rows = rowsOf(campaign);
  const row = rows.heroes[hero.key];
  const words = campaign.heroes
    .filter((other) => other.key !== hero.key)
    .flatMap((other) => {
      const pair = pairKey(hero.key, other.key);
      const pact = growth.pacts[pair];
      return pact ? [{ other, pact, row: rows.pacts[pair] }] : [];
    });
  const beside = words.length > 0 && fitBeside(own.paths, words);
  const title = h`<span class="ps-eyebrow">${campaign.title} · путь героя</span><h2>${hero.name}</h2>`;
  return h`<section class="print-page path-sheet" aria-label="Путь героя: ${hero.name}">
    <header class="ps-head">
      ${hero.img ? h`<img class="ps-face" src="${hero.img.thumb ?? hero.img.src}" alt="" />` : ''}
      <div class="ps-title">${title}
        <p class="pp-lead">Сыграйте поступок одного из путей — и выберите путь. Приём можно применить один раз за приключение, с согласия мастера. Потом передайте опыт другому: умение останется с вами навсегда. Уровень и характеристики от пути не меняются.</p></div>
    </header>
    <div class="pp-roads">${own.paths.map((path) => road(path, row))}</div>
    ${beside ? wordsOf(campaign, words) : ''}
  </section>${
    words.length > 0 && !beside
      ? h`<section class="print-page path-sheet is-words" aria-label="Уговоры героя: ${hero.name}">
    <header class="ps-head is-plain"><div class="ps-title">${title}</div></header>
    ${wordsOf(campaign, words)}
  </section>`
      : ''
  }`;
}
