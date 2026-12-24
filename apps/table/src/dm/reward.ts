import type { Campaign, Chapter } from '../data.ts';
import { h, icon, store, type Html } from '../html.ts';
import type { Coin } from '../player/purse.ts';

/**
 * What the table gains at an evening's end, with «Выдать столу» at each line (playtest 2026-12-09,
 * finding 15: «по 50 зм каждому» took four trips to the heroes' pages). The press opens a slip
 * with the line as a note for every card and the coins the line names for each hero, both free to
 * change; one word of the book then reaches every phone (`hand-ui.ts`).
 */
const COIN_WORDS: readonly (readonly [RegExp, Coin])[] = [
  [/^(пм|платин)/i, 'pp'],
  [/^(зм|золот)/i, 'gp'],
  [/^(эм|электрум)/i, 'ep'],
  [/^(см|серебр)/i, 'sp'],
  [/^(мм|медн)/i, 'cp'],
];

/** The coins a line gives each hero («по 50 золотых монет каждому»), or null when it names none. */
export function coinsEach(line: string): { readonly coin: Coin; readonly n: number } | null {
  const found = /по\s+(\d{1,6})\s+([а-яё]+)/i.exec(line);
  const coin = COIN_WORDS.find(([word]) => word.test(found?.[2] ?? ''))?.[1];
  const n = Number(found?.[1]);
  return coin && n >= 1 ? { coin, n } : null;
}

/** What was handed out already, kept with the table: the page is drawn anew, the mark stays. */
const givenKey = (campaign: Campaign): string => `given:${campaign.id}`;
const given = (campaign: Campaign): string[] => store.get<string[]>(givenKey(campaign), []);
export function markGiven(campaign: Campaign, chapter: number, line: number): void {
  const mark = `${String(chapter)}:${String(line)}`;
  if (!given(campaign).includes(mark)) store.set(givenKey(campaign), [...given(campaign), mark]);
}

/** «Что стол получает»: each line with its press, where the book can reach the phones. */
export function rewardList(campaign: Campaign, chapter: Chapter, far: boolean): Html {
  const reward = chapter.reward ?? [];
  if (!reward.length) return h``;
  const out = given(campaign);
  const done = (i: number) => out.includes(`${String(chapter.number)}:${String(i)}`);
  return h`<section class="evening-reward"><h3>Что стол получает</h3>
    <ul class="ticks reward-lines">${reward.map(
      (line, i) =>
        h`<li><span>${line}</span>${far ? h`<button type="button" class="cast is-quiet reward-give ${done(i) ? 'is-given' : ''}" data-act="reward-give" data-chapter="${chapter.number}" data-line="${i}" aria-label="Выдать столу: ${line.slice(0, 60)}">${icon('scroll')}<span>${done(i) ? 'Выдано · ещё раз' : 'Выдать столу'}</span></button>` : ''}</li>`,
    )}</ul>
    ${far ? '' : h`<p class="muted">Без связи с телефонами игроки записывают награду сами: «Найдено» и кошелёк на листе.</p>`}
  </section>`;
}
