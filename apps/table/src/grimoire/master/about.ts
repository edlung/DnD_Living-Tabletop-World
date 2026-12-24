import type { Campaign } from '../../data.ts';
import { dmText } from '../../dm/cards.ts';
import { includeLine, splitLimits } from '../../dm/limits.ts';
import { sheetOf } from '../../dm/master-sheet.ts';
import { lengthLine } from '../../length.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { hush, ink, pageHead } from '../kit.ts';
import type { Desk } from './desk.ts';
import type { Spread } from './leaves.ts';

/**
 * «О книге»: what the master reads the day before. On the left what the story is, how long and in
 * what voice; on the right what is said to the table before the first word (what will not be here,
 * how a scene is stopped) and, folded away, where the story leads.
 */
const list = (lines: readonly string[]): Html =>
  h`<ul class="dots">${lines.map((x) => h`<li>${x}</li>`)}</ul>`;

/** What the table is told before the first evening: also on the book's title page. */
export function boundaries(campaign: Campaign): Html {
  const { never, agreed } = splitLimits(campaign.brief.exclude);
  if (!never.length && !agreed.length) return raw('');
  return h`${never.length ? h`<h3>Чего не будет</h3>${list(never)}` : ''}${agreed.length ? h`<h3>Как остановить сцену</h3>${list(agreed)}` : ''}`;
}

/** «8 вечеров по 2 ч 20 мин». */
export const lengthOfStory = (campaign: Campaign): string =>
  campaign.brief.duration ? lengthLine(campaign.brief.duration).replace(' · ', ' ') : '';

export function about(desk: Desk): Spread {
  const { campaign } = desk;
  const { brief } = campaign;
  const sheet = sheetOf(campaign);
  const themes = (brief.include ?? []).map(includeLine).filter((x) => !/игрок|аудитория/i.test(x));
  const facts = [
    lengthOfStory(campaign),
    campaign.audience ? `возраст ${campaign.audience}` : '',
  ].filter(Boolean);
  return {
    left: h`<div class="card" data-k="about">${pageHead('О чём эта книга', facts.join(', '))}<div class="how">
      ${paragraphs(brief.intent)}
      ${brief.setting ? h`<h3>Где и когда</h3>${paragraphs(brief.setting)}` : ''}
      ${brief.tone ? h`<h3>Каким голосом рассказывать</h3>${paragraphs(brief.tone)}` : ''}
      ${themes.length ? h`<h3>О чём играем</h3>${list(themes)}` : ''}</div></div>`,
    right: h`<div class="card" data-k="about-r">${pageHead('Скажите столу', 'Две минуты до первого вечера, и всем спокойно.')}<div class="how">
      ${boundaries(campaign)}
      ${sheet ? h`<details data-k="sheet"><summary>${sheet.title}</summary>${hush(dmText(sheet.text))}</details>` : ''}
      ${campaign.routes?.decision ? h`<details data-k="leads"><summary>К чему ведёт история</summary>${hush(dmText(campaign.routes.decision))}</details>` : ''}
      <p class="words">${ink({ act: 'g-tab', data: { tab: 'truth' } }, 'Вся правда для мастера', { mark: 'key', extra: 'main' })}${ink({ act: 'g-tab', data: { tab: 'gather' } }, 'К сбору', { mark: 'party' })}${ink({ act: 'g-tab', data: { tab: 'world' } }, 'Посмотреть карту и места', { mark: 'eye' })}<a class="ink" href="#print-${campaign.id}"><span>Напечатать памятку и листы героев</span></a></p></div></div>`,
  };
}
