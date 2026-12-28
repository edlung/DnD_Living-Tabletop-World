import { ADVICE, ROUND, wordsOf } from '../../dm/rules-words.ts';
import { h } from '../../html.ts';
import { ink, pageHead } from '../kit.ts';
import type { Desk } from './desk.ts';
import type { Spread } from './leaves.ts';

/**
 * «Как вести игру»: for whoever leads for the first time. Not the rules (they lie on their own
 * page) but the craft: the round of play, what a throw is, a fight in a minute, and what to do when
 * nobody knows. The words are the table's own (`dm/rules-words.ts`).
 */
export function school(desk: Desk): Spread {
  return {
    left: h`<div class="card" data-k="school-l">${pageHead('Как вести игру', 'Вы рассказчик и судья. Историю даёт книга.')}<ol class="how-goes">${ROUND.map(
      ([name, text]) => h`<li><div><b>${name}</b> ${text}</div></li>`,
    )}</ol>${ADVICE.map(([name, text]) => h`<h3>${name}</h3><p>${text}</p>`)}</div>`,
    right: h`<div class="card" data-k="school-r">${pageHead('Слова игры', 'По одному предложению на каждое.')}<dl class="law">${wordsOf(
      desk.campaign.noDeathSaves === true,
    ).map(
      ([name, text]) => h`<div><dt>${name}</dt><dd>${text}</dd></div>`,
    )}</dl><p>Перед первым вечером прочтите сами, что стоит за историей: пять минут, и на любой вопрос стола найдётся ответ.</p><p class="words">${ink({ act: 'g-tab', data: { tab: 'truth' } }, 'Вся правда для мастера', { mark: 'key', extra: 'main' })}</p><p class="words">${ink({ act: 'g-tab', data: { tab: 'rules' } }, 'Правила и состояния', { mark: 'shield' })}${ink({ act: 'g-tab', data: { tab: 'help' } }, 'Как устроена книга', { mark: 'quill' })}</p></div>`,
  };
}
