import type { Campaign } from '../data.ts';
import { h, icon, type Html } from '../html.ts';
import { evening, plural } from '../words.ts';
import type { Leaf } from './leaves.ts';
import { marksOf, toggleFound, togglePlayed, type PathRow } from './path.ts';
import { outcomeAction } from './outcome.ts';

/**
 * The path on the contents page (offline Stage 1420, ADR 0086): each evening of the book with its
 * hint and the days the log saw it, and «сыгран» to press beside it; above them, how far the table
 * is and that the order is a hint.
 */
const dayWord = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

function hint(row: PathRow, ribboned: boolean): string {
  const parts: string[] = [];
  if (row.status === 'here') parts.push(ribboned ? 'Лента здесь' : 'Открыт последним');
  if (row.played) parts.push('сыгран');
  if (row.status === 'next') parts.push('Дальше по книге');
  if (row.clues.of > 0 && (row.clues.found > 0 || row.played || row.status === 'here'))
    parts.push(`улики: найдено ${String(row.clues.found)} из ${String(row.clues.of)}`);
  if (row.days.length) parts.push(`в журнале: ${row.days.slice(-3).map(dayWord).join(', ')}`);
  const text = parts.join(' · ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function pathList(
  campaign: Campaign,
  leaves: readonly Leaf[],
  rows: readonly PathRow[],
  ribboned: boolean,
  meta: (chapter: number) => string,
): Html {
  const played = rows.filter((r) => r.played).length;
  const next = rows.find((r) => r.status === 'next');
  return h`<p class="path-sum">Сыграно ${played} из ${rows.length} ${plural(rows.length, 'вечера', 'вечеров', 'вечеров')}${next ? h` · дальше по книге: <b>${evening(next.chapter)}</b>` : ''}. Порядок — подсказка, не замок: открыть можно любой вечер.</p>
    <ol class="toc path">${rows.map((row) => {
      const chapter = campaign.chapters.find((c) => c.number === row.chapter);
      if (!chapter) return '';
      const index = leaves.findIndex((l) => l.kind === 'chapter' && l.chapter === row.chapter);
      const said = hint(row, ribboned);
      return h`<li class="path-row is-${row.status}${row.played ? ' is-played' : ''}">
        <button type="button" class="path-go" data-act="go" data-to="${index}">
          <span class="toc-num">${evening(chapter.number)}</span>
          <span class="toc-title">${chapter.title}</span>
          <span class="toc-meta">${meta(chapter.number)}</span>
          ${said ? h`<span class="path-hint">${said}</span>` : ''}
          <span class="toc-page">${index * 2 + 1}</span></button>
        <button type="button" class="played-toggle" data-act="played" data-chapter="${chapter.number}" aria-pressed="${String(row.played)}" aria-label="${evening(chapter.number)} сыгран" title="${row.played ? 'Снять отметку «сыгран»' : 'Отметить вечер сыгранным'}">${icon('check')}</button>
      </li>`;
    })}</ol>`;
}

/** «Вечер сыгран» on the evening's last spread, beside the ribbon. */
export function playedButton(campaign: Campaign, chapter: number): Html {
  const on = marksOf(campaign).played.includes(chapter);
  return h`<button type="button" class="cast is-wide is-quiet played-mark" data-act="played" data-chapter="${chapter}" aria-pressed="${String(on)}">${icon('check')}<span>Вечер сыгран</span></button>`;
}

/** «Стол нашёл» on a clue of the clues' spread. */
export function foundButton(campaign: Campaign, clue: string): Html {
  const on = marksOf(campaign).found.includes(clue);
  return h`<button type="button" class="found-toggle" data-act="found" data-key="${clue}" aria-pressed="${String(on)}">${icon('check')}<span>Стол нашёл</span></button>`;
}

/** A clue or outcome can be halfway down either page. Keep the reader and keyboard at its mark. */
export function redrawMark(pages: HTMLElement[], target: HTMLElement, draw: () => void): void {
  const scroll = pages.map((page) => page.scrollTop);
  const page = target.closest('.page-body');
  const controls = () =>
    [...(page?.querySelectorAll<HTMLElement>('[data-act]') ?? [])].filter(
      (el) => el.dataset['act'] === target.dataset['act'],
    );
  const pressed = controls().indexOf(target);
  draw();
  pages.forEach((el, i) => {
    el.scrollTop = scroll[i] ?? 0;
  });
  controls()[pressed]?.focus({ preventScroll: true });
}

/** A press on the path's marks; true when it was one (the book redraws the spread). */
export function pathAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act === 'played') {
    togglePlayed(campaign, Number(target.dataset['chapter'] ?? 0));
    return true;
  }
  if (act === 'found') {
    toggleFound(campaign, target.dataset['key'] ?? '');
    return true;
  }
  return outcomeAction(campaign, act, target);
}
