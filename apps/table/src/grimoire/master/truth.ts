import { dmText } from '../../dm/cards.ts';
import { isSheet, sheetsOf, truthOf } from '../../dm/master-sheet.ts';
import { h, paragraphs, raw } from '../../html.ts';
import { evening } from '../../words.ts';
import { face, hush, ink, pageHead } from '../kit.ts';
import { chapterAt, type Desk } from './desk.ts';
import type { Spread } from './leaves.ts';

/**
 * «Вся правда»: what a master must know before the first evening and had to gather leaf by leaf —
 * who hides what, and how the evenings hang together (2026-12-24: the culprit of a mystery was found
 * only in the fifth person's dark box). For the master's eyes, and behind «О чём эта книга».
 */
export function truth(desk: Desk): Spread {
  const { campaign, look } = desk;
  const hiding = campaign.people.filter((person) => person.secret);
  // In a story of the master's own the truth is also in its finds and in the notes to its evenings (ADR 0124).
  const meaning = campaign.mine ? campaign.clues.filter((clue) => clue.statement) : [];
  const really = truthOf(campaign);
  const sheet = sheetsOf(campaign, chapterAt(desk)).find(isSheet);
  return {
    left: h`<div class="card" data-k="truth">${pageHead('Вся правда', 'Только для вас: игроки узнают это по ходу истории.')}<div class="how">
      ${really.length ? h`<h3>Что стоит за историей</h3>${hush(h`${really.map((line) => paragraphs(line))}`)}` : ''}${sheet ? h`<p class="words">${ink({ act: 'g-sheet-pick', data: { n: sheet.n } }, 'Весь лист мастера', { mark: 'quill', key: 'sheet' })}</p>` : ''}${really.length && hiding.length ? h`<h3>Кто что скрывает</h3>` : ''}
      ${
        hiding.length
          ? h`<ul class="secrets">${hiding.map(
              (person) =>
                h`<li data-k="${person.key}">${face(look.face(person.key))}<div><h3>${person.name}</h3>${hush(paragraphs(person.secret))}</div></li>`,
            )}</ul>`
          : meaning.length
            ? ''
            : h`<p>В этой истории никто ничего не прячет.</p>`
      }${meaning.length ? h`<h3>Что значат находки</h3><ul class="secrets-found">${meaning.map((clue) => h`<li data-k="${clue.key}"><b>${clue.name}.</b> ${clue.statement ?? ''}</li>`)}</ul>` : ''}</div></div>`,
    right: h`<div class="card" data-k="truth-r">${pageHead('Как держатся вечера', 'Зачем каждый из них и к чему всё идёт.')}<div class="how">
      <ol class="plan-of">${campaign.chapters.map(
        (chapter) =>
          h`<li data-k="${chapter.number}"><h3>${evening(chapter.number)}. ${chapter.title}</h3>${paragraphs(chapter.goal)}${campaign.mine && chapter.dmNote ? hush(paragraphs(chapter.dmNote)) : ''}</li>`,
      )}</ol>
      ${campaign.routes?.decision ? h`<h3>К чему ведёт история</h3>${hush(dmText(campaign.routes.decision))}` : raw('')}
      <p class="words">${ink({ act: 'g-tab', data: { tab: 'about' } }, 'О чём эта книга', { mark: 'quill' })}${ink({ act: 'g-tab', data: { tab: 'gather' } }, 'К сбору', { mark: 'party' })}</p></div></div>`,
  };
}
