import type { Ability, Campaign, Chapter, Check } from '../data.ts';
import { h, icon, raw, type Html } from '../html.ts';
import { chosenLevel } from '../party.ts';
import { ABILITY, SKILLS } from '../words.ts';
import { dmText } from './cards.ts';
import { rewardList } from './reward.ts';

/**
 * What a pack says of an evening and the book did not show before offline Stage 1520: the
 * evening's length in the book's words, the level the book leads it at (with one press to bring
 * the table there), its puzzle with hints, what the table gains, when a rest fits — and every way a
 * scene's check can be made, each with its difficulty, where the book showed the first only.
 */
type Option = NonNullable<Check['options']>[number];

const abilityName = (id: string | undefined): string | null =>
  id && id in ABILITY ? ABILITY[id as Ability].name : null;

/** A check's way as the table hears it: «Сила (Атлетика)», «Сила», «Спасбросок: Сила». */
export function optionName(option: Option['check']): string | null {
  if (option.kind === 'skill') {
    const skill = SKILLS[option.skill ?? ''];
    return skill ? `${ABILITY[skill.ability].name} (${skill.name})` : null;
  }
  const ability = abilityName(option.ability);
  if (!ability) return null;
  return option.kind === 'save' ? `Спасбросок: ${ability}` : ability;
}

/** What «Позвать к броску на ТВ» says, from the pressed button's own data. */
export function callTitle(data: DOMStringMap): string | null {
  return optionName({
    kind: data['kind'] ?? 'skill',
    ...(data['skill'] ? { skill: data['skill'] } : {}),
    ...(data['ability'] ? { ability: data['ability'] } : {}),
  });
}

const callData = (option: Option['check']): Html =>
  h`data-act="call" data-kind="${option.kind}" ${option.skill ? h`data-skill="${option.skill}"` : ''} ${option.ability ? h`data-ability="${option.ability}"` : ''}`;

/** The ways a check names, read anew: those the client can say aloud. */
export const waysOf = (check: Check | null | undefined): readonly Option[] =>
  (check?.options ?? []).filter((option) => optionName(option.check) !== null);

/** One way: the wide button under the check, as before. Several: a row each, and a press on the row calls for that roll on the TV. */
export function checkWays(check: Check): Html {
  const ways = waysOf(check);
  const [only] = ways;
  if (!only) return raw('');
  if (ways.length === 1)
    return h`<button type="button" class="cast is-wide" ${callData(only.check)}>${icon('tv')}<span>Позвать к броску на ТВ</span></button>`;
  return wayRows(ways);
}

/** A row for each way: its name, its difficulty, and a press that calls for that roll on the TV. */
export function wayRows(ways: readonly Option[]): Html {
  return h`<ul class="check-ways" aria-label="Чем можно пройти проверку">${ways.map(
    (way) =>
      h`<li><button type="button" class="check-way" data-dc="${way.dc ?? 0}" ${callData(way.check)} title="Позвать к броску на ТВ">
        <span class="way-name">${optionName(way.check) ?? ''}</span>${way.dc ? h`<b class="dc">Сл&nbsp;${way.dc}</b>` : ''}
        <span class="way-call">${icon('tv')}На ТВ</span></button></li>`,
  )}</ul>`;
}

/** Under the evening's goal: its length and level by the book, and the press that raises the table. */
export function eveningFacts(campaign: Campaign, chapter: Chapter): Html {
  const level = chapter.level;
  if (!chapter.duration && !level) return raw('');
  const table = chosenLevel(campaign);
  return h`<div class="evening-facts">
    <p class="muted">${[
      chapter.duration ? `Вечер по книге: ${chapter.duration}` : '',
      level ? `Уровень героев по книге: ${String(level)}` : '',
    ]
      .filter(Boolean)
      .join(' · ')}</p>
    ${
      level && level > table
        ? h`<div class="level-hint"><p>Книга ведёт этот вечер на ${level}-м уровне, а стол сейчас на ${table}-м.</p>
        <button type="button" class="cast is-wide" data-act="level" data-to="${level}">${icon('plus')}<span>Поднять уровень стола до ${level}</span></button></div>`
        : ''
    }
  </div>`;
}

export function puzzleCard(chapter: Chapter): Html {
  const puzzle = chapter.puzzle;
  if (!puzzle?.prompt) return raw('');
  const hints = puzzle.hints ?? [];
  return h`<section class="puzzle-card"><h3>${icon('dice')}Загадка вечера</h3>
    ${dmText(puzzle.prompt)}
    ${
      hints.length || puzzle.solution
        ? h`<details class="dm-note"><summary>Подсказки и разгадка</summary>
        ${hints.length ? h`<ol class="hints">${hints.map((hint) => h`<li>${hint}</li>`)}</ol><p class="muted">Давайте по одной, когда стол застрял.</p>` : ''}
        ${puzzle.solution ? h`<p><b>Разгадка.</b> ${puzzle.solution}</p>` : ''}</details>`
        : ''
    }
  </section>`;
}

/**
 * On the evening's ending: what the table gains, each line with «Выдать столу», and when a rest
 * fits — with «Объявить отдых» where the book speaks of it (playtest 2026-12-09, findings 15, 16).
 */
export function gainsAndRest(chapter: Chapter, far: boolean, rest: Html): Html {
  return h`${rewardList(chapter, far)}
    ${chapter.rest ? h`<section class="evening-rest"><h3>Отдых</h3>${dmText(chapter.rest)}<div class="cast-row">${rest}</div></section>` : ''}`;
}

/**
 * On an evening's ending (offline Stage 1650): the next evening is played a level higher. Said
 * with the press that raises the table, which the players' cards follow.
 */
export function levelUp(campaign: Campaign, chapter: Chapter): Html {
  const next = campaign.chapters.find((c) => c.number === chapter.number + 1);
  if (!next?.level || !chapter.level || next.level <= chapter.level) return raw('');
  const table = chosenLevel(campaign);
  return h`<section class="level-up"><h3>${icon('plus')}Новый уровень</h3>
    <p>После этого вечера герои поднимаются на ${next.level}-й уровень: больше хитов, новые умения, у заклинателей — новые ячейки. Скажите об этом столу — это награда за пройденное.</p>
    ${
      next.level > table
        ? h`<button type="button" class="cast is-wide" data-act="level" data-to="${next.level}">${icon('plus')}<span>Поднять уровень стола до ${next.level}</span></button>
        <p class="muted">Карточки на телефонах, которые на связи с книгой, поднимутся сами; остальным игрокам — «+» у уровня на карточке.</p>`
        : h`<p class="muted">Стол уже на ${table}-м уровне.</p>`
    }
  </section>`;
}

/** The same texts for the book's search. */
export const extrasText = (chapter: Chapter): string =>
  [
    chapter.puzzle?.prompt,
    ...(chapter.puzzle?.hints ?? []),
    chapter.puzzle?.solution,
    ...(chapter.reward ?? []),
    chapter.rest,
  ]
    .filter(Boolean)
    .join(' ');
