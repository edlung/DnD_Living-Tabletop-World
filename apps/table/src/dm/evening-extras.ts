import type { Ability, Campaign, Chapter, Check } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { atLevel } from '../levels.ts';
import { chosenLevel } from '../party.ts';
import { riseLevels } from '../rises.ts';
import { ABILITY, SKILLS } from '../words.ts';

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

/** The ways a check names, read anew: those the client can say aloud. */
export const waysOf = (check: Check | null | undefined): readonly Option[] =>
  (check?.options ?? []).filter((option) => optionName(option.check) !== null);

/** Somebody at the table has a choice to make at this level (ADR 0123). */
const choosesAt = (campaign: Campaign, at: number): boolean =>
  campaign.heroes.some((hero) => riseLevels(atLevel(hero.bare ?? hero.sheet, at)).includes(at));

/**
 * On an evening's ending (offline Stage 1650): the next evening is played a level higher. Said
 * with the press that raises the table, which the players' cards follow.
 */
export function levelUp(campaign: Campaign, chapter: Chapter): Html {
  const next = campaign.chapters.find((c) => c.number === chapter.number + 1);
  if (!next?.level || !chapter.level || next.level <= chapter.level) return raw('');
  const table = chosenLevel(campaign);
  if (next.level <= table)
    return h`<section class="level-up"><h3>Новый уровень</h3><p>Стол уже на ${table}-м уровне. Скажите об этом всем: это награда за пройденное.</p></section>`;
  return h`<section class="level-up"><h3>Новый уровень</h3>
    <p>После этого вечера герои поднимаются на ${next.level}-й уровень: больше хитов, новые умения, у заклинателей — новые ячейки.${choosesAt(campaign, next.level) ? ' И каждый выбирает, чем стал сильнее: прибавка к характеристикам или черта.' : ''} Скажите об этом столу — это награда за пройденное.</p>
    <button type="button" class="cast is-wide" data-act="level" data-to="${next.level}"><span>Поднять уровень стола до ${next.level}</span></button>
    <p class="muted">Карточки на телефонах, которые на связи с книгой, поднимутся сами; остальным игрокам — «+» у уровня на карточке.</p>
  </section>`;
}

/** «Приготовьте: монету, крышку, блюдце.», and the line «ПОД РУКОЙ. …» on the sheet of a short book. */
const THINGS =
  /(?:^|[.!?…»]\s+)(Приготовьте(?=[\s:])[^\n]*?[.!?…]|ПОД РУКОЙ\.\s[^\n]*?[.!?…])(?=\s|$)/gm;
/**
 * The real things an evening is played with, in the words of its own note or sheets: a master read
 * of the candle or the seven matches only in the scene that wanted them on the table (2026-12-29).
 */
export const thingsFor = ({ dmNote, guide }: Chapter): readonly string[] =>
  [dmNote, ...(guide ?? []).map(({ text }) => text)]
    .flatMap((text) => [...text.matchAll(THINGS)])
    .map(([, said = '']) =>
      said.replace(/^ПОД РУКОЙ\.\s+(.)/, (_, first: string) => `Под рукой: ${first.toLowerCase()}`),
    );

/** The same texts for the book's search. */
export const riddleText = ({ puzzle }: Chapter): string =>
  [puzzle?.prompt, ...(puzzle?.hints ?? []), puzzle?.solution].filter(Boolean).join(' ');
/** And what it leaves the table with, on its last page. */
export const gainsText = (chapter: Chapter): string =>
  [...(chapter.reward ?? []), chapter.rest].filter(Boolean).join(' ');
