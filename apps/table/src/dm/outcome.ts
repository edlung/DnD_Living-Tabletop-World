import type { Campaign, Chapter } from '../data.ts';
import { h, icon, store, type Html } from '../html.ts';
import { write } from './journal.ts';

/**
 * How an evening ended, marked by the DM on its last spread (playtest 2026-12-09, finding 13:
 * «Итог вечера» said nothing of the decision the table took). Each of the book's «если — то» lines
 * has «Так вышло»; a marked one is written to the journal and told to the table in «Итог вечера»
 * and «В прошлый раз» by its «если» part — what the table itself did. The «то» part is the DM's.
 */
const keyOf = (campaign: Campaign): string => `outcomes:${campaign.id}`;

export const outcomesOf = (campaign: Campaign): string[] =>
  store.get<string[]>(keyOf(campaign), []);

/** The «если» part as a plain statement: «Если герои назвали маршрут.» → «Герои назвали маршрут». */
export function happened(condition: string): string {
  const words = condition
    .trim()
    .replace(/^если\s+/i, '')
    .replace(/[.;]+$/, '');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** «Что из этого следует» with a mark at each line. */
export function consequences(campaign: Campaign, chapter: Chapter): Html {
  const list = chapter.consequences ?? [];
  if (!list.length) return h``;
  const marked = outcomesOf(campaign);
  return h`<section class="outcomes"><h3>Что из этого следует</h3>
    <dl class="ifthen">${list.map((c, i) => {
      const on = marked.includes(`${String(chapter.number)}:${String(i)}`);
      return h`<div class="${on ? 'is-so' : ''}"><dt>${c.if}</dt><dd>${c.then}</dd>
        <button type="button" class="found-toggle outcome-toggle" data-act="outcome" data-chapter="${chapter.number}" data-line="${i}" aria-pressed="${String(on)}" title="Отмеченное попадёт в «Итог вечера» и «В прошлый раз»">${icon('check')}<span>Так вышло</span></button></div>`;
    })}</dl>
    <p class="muted">Отметьте, что вышло у стола: «Итог вечера» и «В прошлый раз» скажут об этом словами строки «если». Что из этого следует, остаётся у вас.</p>
  </section>`;
}

/** «Так вышло» pressed; true when the press was it (the book redraws the spread). */
export function outcomeAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act !== 'outcome') return false;
  const chapter = campaign.chapters.find((c) => String(c.number) === target.dataset['chapter']);
  const index = Number(target.dataset['line']);
  const line = chapter?.consequences?.[index];
  if (!chapter || !line) return true;
  const key = `${String(chapter.number)}:${String(index)}`;
  const list = outcomesOf(campaign);
  const on = !list.includes(key);
  store.set(keyOf(campaign), on ? [...list, key] : list.filter((k) => k !== key));
  const words = happened(line.if);
  write(campaign, 'note', on ? `Чем кончилось: ${words}` : `Отметка снята: ${words}`, {
    bright: `${on ? '' : '-'}end:${words}`,
  });
  return true;
}
