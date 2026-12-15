import type { Campaign, Hero } from '../data.ts';
import { h, icon, raw, type Html } from '../html.ts';
import { canChoose, canGoBack, chosenPath, heroStage, moveOf, pactStage } from './rows.ts';
import { heroState, pactState, quoted, shortName, STEPS } from './words.ts';
import {
  pairKey,
  type Growth,
  type GrowthPath,
  type GrowthRows,
  type HeroRow,
  type Memo,
} from './types.ts';

/**
 * A hero's path and the words given between heroes, as the player's card and the DM's book both
 * draw them (ADR 0114). Only what a player may read: the DM's scenes and continuations are the
 * book's own (`dm/growth-page.ts`). Each button says what it does in `data-g`; whoever draws the
 * markup answers the press.
 */
export interface Look {
  readonly campaign: Campaign;
  readonly growth: Growth;
  readonly rows: GrowthRows;
  readonly hero: string;
  /** The scene a memo was written at, in the DM's book; the card does not know it. */
  readonly where?: (page: string) => string | null;
}

type Data = Readonly<Record<string, string>>;

/** A press of the path: `data-act` is for the DM's book, which hears nothing else. */
export function press(what: string, label: string, data: Data, style = ''): Html {
  const rest = Object.entries(data).map(([key, value]) => h` data-${key}="${value}"`);
  return h`<button type="button" class="paper-btn ${style}" data-act="growth" data-g="${what}"${rest}>${label}</button>`;
}

export function memoMarkup(look: Look, memo: Memo, title: string): Html {
  const where = memo.page ? look.where?.(memo.page) : null;
  return h`<div class="growth-memo"><small>${title}${where ? h` · ${where}` : ''}</small><p>${memo.text}</p></div>`;
}

/** The four steps as a road with its stops: what was played, and the one the hero stands at. */
export function stepsMarkup(row: HeroRow | undefined): Html {
  const next = STEPS.findIndex(([, done]) => !done(row));
  return h`<ol class="growth-steps" aria-label="Шаги пути">${STEPS.map(
    ([name, done], i) =>
      h`<li class="${done(row) ? 'is-done' : ''}"${i === next ? raw(' aria-current="step"') : ''}><i>${done(row) ? icon('check') : i + 1}</i><span>${name}</span></li>`,
  )}</ol>`;
}

const echo = (label: string, text: string): Html =>
  h`<p class="growth-echo"><b>${label}</b> ${text}</p>`;

/** A path not taken: how it opens, what it gives. */
function offered(look: Look, path: GrowthPath, row: HeroRow | undefined): Html {
  const deed = row?.deeds?.[path.key];
  const data = { hero: look.hero, path: path.key };
  return h`<article class="growth-path${deed ? ' is-open' : ''}">
    <h3>${path.title}</h3>
    ${deed ? memoMarkup(look, deed, 'Поступок сыгран') : h`<p class="growth-deed">${path.deed}</p>`}
    <details class="growth-more" data-fold="more-${path.key}"><summary>Приём ${quoted(path.skill)}</summary><p>${path.effect}</p>${echo('Наследие.', path.echo)}</details>
    ${
      deed
        ? canChoose(row, path.key)
          ? press('choose', row.chosen ? 'Сменить путь' : 'Выбрать путь', data, 'is-primary')
          : ''
        : press('deed', 'Записать поступок', data)
    }
  </article>`;
}

/** The path the hero took: the technique in full, what came of it, what stays. */
function taken(look: Look, path: GrowthPath, row: HeroRow): Html {
  const data = { hero: look.hero };
  const deed = row.deeds?.[path.key];
  return h`<article class="growth-path is-taken">
    <span class="eyebrow">${path.title}</span>
    <h3>${path.skill}</h3>
    <p>${path.effect}</p>
    ${row.used ? memoMarkup(look, row.used, 'Что изменилось') : press('use', 'Отметить приём', data, 'is-primary')}
    ${row.gift ? memoMarkup(look, row.gift, 'Опыт передан') : ''}
    ${
      !row.used
        ? echo('После передачи опыта останется:', path.echo)
        : row.gift
          ? echo('Теперь всегда.', path.echo)
          : h`<div class="growth-gift"><p><b>Передайте опыт.</b> ${path.gift}</p>${echo('Останется навсегда.', path.echo)}${press('gift', 'Записать, кому', data, 'is-primary')}</div>`
    }
    ${deed ? memoMarkup(look, deed, 'С чего всё началось') : ''}
  </article>`;
}

const LEAD: Readonly<Record<'deed' | 'choose', string>> = {
  deed: 'Каждый путь открывает свой поступок. Сыграйте его за столом, потом запишите — и выберите путь.',
  choose: 'Выберите открытый путь или сыграйте поступок другого.',
};

/** The hero's path: two roads, or the one taken with the other folded beside it. */
export function pathMarkup(look: Look): Html {
  const paths = look.growth.heroes[look.hero]?.paths;
  if (!paths) return raw('');
  const row = look.rows.heroes[look.hero];
  const stage = heroStage(row);
  const mine = chosenPath(look.growth, look.hero, row);
  const back = canGoBack(row)
    ? h`<button type="button" class="growth-back" data-act="growth" data-g="back" data-hero="${look.hero}">${icon('undo')}<span>Убрать последнюю запись</span></button>`
    : '';
  if (!mine || !row)
    return h`<p class="growth-lead">${LEAD[stage === 'choose' ? 'choose' : 'deed']}</p>
      <div class="growth-paths">${paths.map((path) => offered(look, path, row))}</div>${back}`;
  const other = paths.find((path) => path.key !== mine.key);
  return h`${taken(look, mine, row)}
    ${
      stage === 'skill' && other
        ? h`<details class="growth-other" data-fold="other-${other.key}"><summary>Другой путь: ${other.title}</summary><p class="growth-lead">Пока приём не использован, путь можно сменить — если сыграть другой поступок.</p>${offered(look, other, row)}</details>`
        : ''
    }${back}`;
}

export function faceOf(campaign: Campaign, key: string): Html {
  const hero: Hero | undefined = (campaign.roster ?? campaign.heroes).find((x) => x.key === key);
  return hero?.img
    ? h`<img class="growth-face" src="${hero.img.thumb ?? hero.img.src}" alt="" />`
    : h`<i class="growth-face" aria-hidden="true">${shortName(campaign, key).slice(0, 1)}</i>`;
}

/** The hero's word with one companion, folded to a line that says how it stands. */
export function pactMarkup(look: Look, other: string, open = false): Html {
  const pair = pairKey(look.hero, other);
  const pact = look.growth.pacts[pair];
  if (!pact) return raw('');
  const row = look.rows.pacts[pair];
  const stage = pactStage(row);
  const move = moveOf(pact, row);
  const data = { pair };
  const actions = {
    ask: press('pact', 'Записать уговор', data),
    trial: h`${press('keep', 'Слово сдержали', data, 'is-primary')}${press('strain', 'Не получилось', data, 'is-quiet')}`,
    mend: press('keep', 'Исправили вместе', data, 'is-primary'),
    move: press('duet', 'Отметить общий ход', data, 'is-primary'),
    done: raw(''),
  }[stage];
  return h`<details class="growth-pact" data-fold="${pair}" data-pair="${pair}" data-stage="${stage}"${open || stage === 'move' ? raw(' open') : ''}>
    <summary>${faceOf(look.campaign, other)}<span class="growth-with"><b>${shortName(look.campaign, other)}</b><small>${pactState(row)}${stage === 'move' ? h`: ${quoted(move.title)}` : ''}</small></span>${icon('right')}</summary>
    <div class="growth-pact-body">
      ${row?.pact ? memoMarkup(look, row.pact, 'Уговор') : h`<p class="growth-ask">${pact.ask}</p>`}
      ${row?.strain ? memoMarkup(look, row.strain, 'Что помешало') : ''}
      ${row?.kept ? memoMarkup(look, row.kept, row.strain ? 'Как исправили' : 'Слово сдержано') : ''}
      ${stage === 'trial' || stage === 'mend' ? h`<p class="growth-trial"><b>${stage === 'mend' ? 'Как исправить.' : 'Проверка слова.'}</b> ${move.trial}</p>` : ''}
      <p class="growth-move"><b>Общий ход ${quoted(move.title)}.</b> ${move.effect}</p>
      ${row?.used ? memoMarkup(look, row.used, 'Что получилось') : ''}
      <div class="growth-presses">${actions}</div>
      ${canGoBack(row) ? h`<button type="button" class="growth-back" data-act="growth" data-g="back" data-pair="${pair}">${icon('undo')}<span>Убрать последнюю запись</span></button>` : ''}
    </div>
  </details>`;
}

export const PACT_LEAD =
  'Два героя дают друг другу слово и держат его — или вместе исправляют то, что сорвалось. За это паре один общий ход на всё приключение.';

/** What the hero has ready, in a few words: for the card's heading and the book's lines. */
export function standing(look: Look, companions: readonly string[]): string {
  const row = look.rows.heroes[look.hero];
  const ready = companions.some(
    (other) => pactStage(look.rows.pacts[pairKey(look.hero, other)]) === 'move',
  );
  return `${heroState(row)}${ready ? ' · есть общий ход' : ''}`;
}
