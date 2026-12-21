import type { Campaign } from '../data.ts';
import { bookOf } from '../groups.ts';
import { h, store, type Html } from '../html.ts';
import { castButton } from './cards.ts';
import { journalOf, type JournalLine } from './journal.ts';
import { recordedOutcomes } from './outcome.ts';
import { fullPages, outcomePages, type Told } from './told.ts';

function previews(pages: readonly Told[]): Html {
  return h`${pages.map(
    (page) => h`<article class="decision-sheet"><strong>${page.title}</strong>
  ${page.lines.map((line) => h`<p>${line}</p>`)}
  ${castButton(page, 'Показать на ТВ', 'is-wide', `Показать на ТВ · ${page.title}`)}</article>`,
  )}`;
}

export function decisionPreview(campaign: Campaign, lines: readonly JournalLine[]): Html | '' {
  const pages = outcomePages(campaign, lines);
  return pages.length
    ? h`<details class="dm-note decision-pages"><summary>Решения стола · просмотр перед показом (${pages.length})</summary>${previews(pages)}</details>`
    : '';
}

export function postcardDefaults(campaign: Campaign, lines: readonly JournalLine[]): string[] {
  const decisions = recordedOutcomes(campaign, lines);
  const islands = campaign.chapters
    .filter((c) => c.freeOrder)
    .flatMap((c) =>
      recordedOutcomes(campaign, lines, c.number)
        .filter((d) => decisions.includes(d))
        .slice(-1),
    );
  const defaults = [...new Set([...islands, ...decisions])];
  return [0, 1, 2].map((i) => defaults[i] ?? '');
}
export function postcardPages(words: readonly string[]): Told[] {
  return words.slice(0, 3).flatMap((word, i) => fullPages(`Открытка ${i + 1} из будущего`, [word]));
}
const key = (id: string) => 'postcards:' + id;
export function postcards(campaign: Campaign, chapter: number, page: number): Html | '' {
  if (bookOf(campaign.id) !== 'lighthouse' || chapter !== 12 || page !== 0) return '';
  const lines = journalOf(campaign);
  const choices = recordedOutcomes(campaign, lines);
  const values = store.get<string[]>(key(campaign.id), postcardDefaults(campaign, lines));
  return h`<section class="postcard-editor">
 <h3>Три открытки из будущего</h3>
 <p>Выберите решения стола или напишите письма сами. Перед показом проверьте, что можно прочитать игрокам.</p>
 ${values.slice(0, 3).map(
   (text, i) => h`<label>Открытка ${i + 1}
 ${choices.length ? h`<select aria-label="Решение для открытки ${i + 1}"><option value="">Из решений стола…</option>${choices.map((x) => h`<option value="${x}">${x}</option>`)}</select>` : ''}
 <textarea rows="3" aria-label="Текст открытки ${i + 1}">${text}</textarea></label>`,
 )}
 <button type="button" class="paper-btn" data-act="postcards">Просмотреть перед показом</button>
 <div data-preview></div></section>`;
}

export function bindPostcards(dm: HTMLElement, campaign: Campaign): () => void {
  const update = (event: Event) => {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      const count = input.closest('.own-outcome')?.querySelector('[data-count]');
      if (count) {
        input.setCustomValidity('');
        count.textContent = `${input.value.length} / 4000`;
      }
      return;
    }

    if (!(input instanceof HTMLSelectElement || input instanceof HTMLTextAreaElement)) return;
    const editor = input.closest<HTMLElement>('.postcard-editor');
    if (!editor) return;
    if (input instanceof HTMLSelectElement) {
      const text = input.closest('label')?.querySelector('textarea');
      if (text && input.value) text.value = input.value;
      input.value = '';
    }
    const values = [...editor.querySelectorAll('textarea')].map((x) => x.value);
    store.set(key(campaign.id), values);
    editor.querySelector('[data-preview]')?.replaceChildren();
  };
  dm.addEventListener('input', update);
  return () => {
    dm.removeEventListener('input', update);
  };
}

export function previewPostcards(button: HTMLElement): void {
  const editor = button.closest<HTMLElement>('.postcard-editor');
  const host = editor?.querySelector<HTMLElement>('[data-preview]');
  if (!editor || !host) return;
  const pages = postcardPages([...editor.querySelectorAll('textarea')].map((x) => x.value));
  host.innerHTML = pages.length ? previews(pages).text : 'Напишите хотя бы одну открытку.';
  host.scrollIntoView({ block: 'nearest' });
}
