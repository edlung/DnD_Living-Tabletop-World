import type { Campaign, Chapter } from '../../data.ts';
import { dmText } from '../../dm/cards.ts';
import { decisionFork, discoveryFork } from '../../dm/forks.ts';
import { guidesOf } from '../../dm/master-sheet.ts';
import { happened, selection } from '../../dm/outcome.ts';
import { rewardList } from '../../dm/reward.ts';
import { chosenLevel } from '../../party.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { hush, ink } from '../kit.ts';
import { ownOutcome } from './own-words.ts';

/**
 * What a book writes beside its main road, where the master needs it: before an evening its riddle
 * and the level it is written for; at its end what the table takes away, how it turned out, and
 * what to do when it went another way.
 */
const line = (label: string, text: string | undefined): Html =>
  text ? h`<p><b>${label}</b> ${text}</p>` : raw('');

/** The evening's riddle: the question in the open, its hints and answer under a fold. */
export function riddle(chapter: Chapter): Html {
  const { puzzle } = chapter;
  if (!puzzle?.prompt) return raw('');
  const hints = puzzle.hints ?? [];
  return h`<div class="riddle"><p><b>Загадка вечера.</b></p>${dmText(puzzle.prompt)}${
    hints.length || puzzle.solution
      ? h`<details data-k="riddle"><summary>Подсказки и разгадка</summary>${hints.length ? h`<p class="soft">По одной, когда стол застрял.</p><ol class="hints">${hints.map((x) => h`<li>${x}</li>`)}</ol>` : ''}${puzzle.solution ? hush(line('Разгадка.', puzzle.solution)) : ''}</details>`
      : ''
  }</div>`;
}

/** The book leads this evening higher than the table stands: one press brings it there. */
export function levelHint(campaign: Campaign, chapter: Chapter): Html {
  const table = chosenLevel(campaign);
  const { level } = chapter;
  if (!level || level <= table) return raw('');
  return h`<p class="words"><span>Этот вечер написан для ${level} уровня, а герои на ${table}.</span> ${ink({ act: 'level', data: { to: level } }, `Поднять героев до ${String(level)}`, { mark: 'crown' })}</p>`;
}

/** Under a turn of the evening's end: this is how it was, for the last page and the next evenings. */
export function turnMark(campaign: Campaign, n: number, at: number): Html {
  const chapter = campaign.chapters.find((c) => c.number === n);
  const turn = chapter?.consequences?.[at];
  if (!chapter || !turn) return raw('');
  const { current, archived, earlier, on } = selection(campaign, chapter);
  const so = current.includes(happened(turn.if));
  if (archived) return so ? h`<p class="soft">Так и вышло. Это записано в летописи.</p>` : raw('');
  return h`<p class="words">${ink({ act: 'outcome', data: { chapter: n, line: at } }, so ? 'Снять: вышло иначе' : 'Так и вышло', { mark: 'quill', key: 'so' })}</p><p class="soft">${so ? 'Эти слова лягут на последнюю страницу вечера.' : on && earlier.includes(happened(turn.if)) ? 'В прошлый раз вышло именно так. Отметьте, если и теперь.' : 'Отметьте, и это войдёт в последнюю страницу вечера. Пояснение останется у вас.'}</p>`;
}

/** At an evening's end: what is taken away, the rest, and the roads beside the main one. */
export function besides(campaign: Campaign, chapter: Chapter): Html {
  const guides = guidesOf(chapter);
  return h`${rewardList(campaign, chapter, relayAvailable())}
    ${chapter.rest ? h`<p><b>Когда отдохнуть.</b> ${chapter.rest}</p>` : ''}
    ${ownOutcome(campaign, chapter)}
    ${discoveryFork(campaign, chapter.number)}${decisionFork(campaign, chapter.number)}
    ${chapter.detour ? h`<details data-k="detour"><summary>Пример: стол решил по-своему</summary><p><b>${chapter.detour.choice}</b></p>${paragraphs(chapter.detour.result)}</details>` : ''}
    ${guides.length ? h`<details data-k="guides"><summary>Если пошло иначе</summary>${guides.map((guide) => h`<p><b>${guide.title}.</b></p>${paragraphs(guide.text)}`)}</details>` : ''}`;
}
