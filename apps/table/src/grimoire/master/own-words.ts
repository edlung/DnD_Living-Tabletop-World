import type { Campaign, Chapter } from '../../data.ts';
import { journalOf } from '../../dm/journal.ts';
import { recordedOutcomes, selection } from '../../dm/outcome.ts';
import {
  hasPostcards,
  POSTCARD_MAX,
  postcardPages,
  postcardsOf,
  writePostcard,
} from '../../dm/postcards.ts';
import { h, raw, type Html } from '../../html.ts';
import { ink } from '../kit.ts';
import { leafAt, type Desk } from './desk.ts';

/**
 * Where a book cannot know what the table did, the master writes it: how an evening came out when
 * none of the book's turns was the one, and the lighthouse's three postcards from the future.
 */
export function ownOutcome(campaign: Campaign, chapter: Chapter): Html {
  const { own, current, archived } = selection(campaign, chapter);
  const so = own !== '' && current.includes(own);
  if (archived) return so ? h`<p><b>Вышло по-своему.</b> ${own}</p>` : raw('');
  const data = { chapter: chapter.number };
  return h`<form class="pen own-outcome" data-k="own-${chapter.number}-${so ? 'so' : 'no'}"><label for="own-outcome">${campaign.mine ? 'Чем вечер кончился за вашим столом? Одной фразой' : 'Вышло совсем иначе? Запишите своими словами'}</label><textarea id="own-outcome" data-own data-grow rows="1" maxlength="4000">${own}</textarea>
    <p class="words">${ink({ act: 'outcome-own', data }, so ? 'Записать иначе' : 'Записать исход', { mark: 'quill' })}${so ? ink({ act: 'outcome-remove', data }, 'Снять запись') : ''}</p></form>`;
}

export function postcards(desk: Desk): Html {
  const { campaign } = desk;
  const leaf = leafAt(desk);
  if (leaf.kind !== 'scene' || !hasPostcards(campaign, leaf.chapter, leaf.page)) return raw('');
  const decisions = recordedOutcomes(campaign, journalOf(campaign));
  return h`<details class="postcards" data-k="postcards"><summary>Три открытки: написать и показать</summary>
    <p class="soft">Игроки прочтут на столе ровно эти слова. ${decisions.length ? 'Можно взять решение вашего стола и дописать своё.' : 'Возьмите то, что в вашей истории правда случилось.'}</p>
    ${postcardsOf(campaign).map((words, i) => {
      const pages = postcardPages(words, i);
      return h`<div class="postcard" data-k="postcard-${i}"><label class="own-note"><b>${i + 1}.</b><span class="sr">Открытка ${i + 1}</span><textarea data-own data-postcard="${i}" rows="2" maxlength="${POSTCARD_MAX}" placeholder="Что в ней написано">${words}</textarea></label>
      <p class="words">${pages.map((page, n) => ink({ act: 'cast', data: { view: JSON.stringify(page) } }, n ? `Лист ${String(n + 1)}` : 'На стол', { mark: 'eye', key: `p${String(n)}` }))}${
        decisions.length
          ? h`<label class="pick"><span class="sr">Взять решение стола для открытки ${i + 1}</span><select data-postcard-from="${i}"><option value="">Взять решение стола</option>${decisions.map((x) => h`<option value="${x}">${x}</option>`)}</select></label>`
          : ''
      }</p></div>`;
    })}</details>`;
}

/** Keeps a postcard when the pen leaves it, or when a decision was taken for it. */
export function postcardWritten(desk: Desk, target: EventTarget | null): boolean {
  if (target instanceof HTMLTextAreaElement && target.dataset['postcard']) {
    writePostcard(desk.campaign, Number(target.dataset['postcard']), target.value.trim());
    return true;
  }
  if (target instanceof HTMLSelectElement && target.dataset['postcardFrom']) {
    const field = target
      .closest('.postcard')
      ?.querySelector<HTMLTextAreaElement>('textarea[data-postcard]');
    if (field && target.value) {
      field.value = target.value;
      writePostcard(desk.campaign, Number(target.dataset['postcardFrom']), target.value);
    }
    target.value = '';
    return true;
  }
  return false;
}
