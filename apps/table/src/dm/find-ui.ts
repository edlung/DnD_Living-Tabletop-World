import type { Campaign } from '../data.ts';
import { h, icon, must } from '../html.ts';
import { buildIndex, KIND_WORD, search, type FindEntry, type FindHit } from './find.ts';
import type { Leaf } from './leaves.ts';
import { notesOf } from './margin.ts';

/**
 * The book's search (offline Stage 1370, ADR 0081): «Поиск» among the bookmarks or «/» opens a slip
 * over the book with a field and the results as they are typed; a result opens its spread (a
 * person's card, a clue's place) through the book's own presses, then the slip closes. The query is
 * kept while the book is open, so the next search starts from it.
 */
let lastQuery = '';

function resultButton(hit: FindHit): string {
  const { entry } = hit;
  if (entry.kind === 'rule')
    return h`<li><button type="button" class="find-hit" data-find="close">
     <span class="find-kind">${entry.where}</span><b>${entry.title}</b>
     <span class="find-snippet">${entry.text}</span><small>Закрыть и вернуться к игре</small>
   </button></li>`.text;
  const act =
    entry.kind === 'person' && entry.key
      ? h`data-act="person" data-key="${entry.key}"`
      : entry.kind === 'clue' && entry.key
        ? h`data-act="clue" data-key="${entry.key}"`
        : h`data-act="go" data-to="${entry.leaf}" data-kind="${entry.kind}" ${entry.key === undefined ? '' : h`data-key="${entry.key}"`}`;
  return h`<li><button type="button" class="find-hit" ${act} data-leaf="${entry.leaf}" data-words="${hit.match ? `${hit.before.slice(-18)}${hit.match}${hit.after.slice(0, 18)}` : ''}" data-match="${hit.match}">
    <span class="find-kind">${KIND_WORD[entry.kind]}</span>
    <b>${entry.title}</b><small>${entry.where}</small>
    ${hit.match ? h`<span class="find-snippet">${hit.before}<mark>${hit.match}</mark>${hit.after}</span>` : ''}
  </button></li>`.text;
}

export function openFind(
  dm: HTMLElement,
  campaign: Campaign,
  leaves: readonly Leaf[],
  go: (leaf: number) => void,
  opener: HTMLElement | null,
): void {
  dm.querySelector('.find-slip')?.closest('.book-overlay')?.remove();
  const index: readonly FindEntry[] = buildIndex(campaign, leaves, notesOf(campaign));
  const layer = document.createElement('div');
  layer.className = 'book-overlay';
  layer.innerHTML =
    h`<div class="book-slip find-slip" role="dialog" aria-modal="true" aria-labelledby="find-title">
    <header class="slip-top"><h3 id="find-title">Поиск по книге</h3>
      <button type="button" class="slip-x" data-find="close" aria-label="Закрыть">${icon('close')}</button></header>
    <label class="book-find-field">${icon('search')}<span class="sr-only">Что найти</span><input type="search" autocomplete="off" enterkeyhint="search" placeholder="Имя, место, улика, слово из сцены" value="${lastQuery}" /></label>
    <p class="book-find-count" role="status" aria-live="polite"></p>
    <ul class="find-results"></ul>
  </div>`.text;
  const field = must<HTMLInputElement>(layer, 'input');
  const list = must<HTMLElement>(layer, '.find-results');
  const count = must<HTMLElement>(layer, '.book-find-count');
  const paint = () => {
    lastQuery = field.value;
    const hits = search(index, field.value);
    list.innerHTML = hits.map(resultButton).join('');
    const q = field.value.trim();
    count.textContent =
      q.length < 2
        ? 'Наберите хотя бы две буквы.'
        : hits.length === 0
          ? 'Ничего не нашлось.'
          : `Найдено: ${String(hits.length)}${hits.length === 40 ? ' (первые 40)' : ''}.`;
  };
  const close = (refocus = true) => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (refocus && opener?.isConnected) opener.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && event.target === field) {
      event.preventDefault();
      list.querySelector<HTMLElement>('.find-hit')?.click();
    } else if (event.key === 'ArrowDown' && event.target === field) {
      event.preventDefault();
      list.querySelector<HTMLElement>('.find-hit')?.focus();
    }
  };
  field.addEventListener('input', paint);
  layer.addEventListener('click', (event) => {
    const hit = (event.target as Element).closest<HTMLElement>('.find-hit');
    if (hit?.dataset['find'] === 'close') {
      close();
      return;
    }
    if (hit) {
      // The book's own press opens it (it hears the click after this); the slip goes a moment
      // later so the press still finds its button in the book.
      if (hit.dataset['act'] === 'person') go(Number(hit.dataset['leaf'] ?? 0));
      window.setTimeout(() => {
        close(false);
      }, 0);
      return;
    }
    if (event.target === layer || (event.target as Element).closest('[data-find="close"]')) close();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  paint();
  field.focus();
  field.select();
}
