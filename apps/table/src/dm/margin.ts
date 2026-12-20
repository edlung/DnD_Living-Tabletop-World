import type { Campaign } from '../data.ts';
import { h, icon, must, store } from '../html.ts';
import { leafKey, whereOf, type Notes } from './find.ts';
import type { Leaf } from './leaves.ts';
import { write } from './journal.ts';

/**
 * The DM's notes in the margins (offline Stage 1370, ADR 0081): one note a spread, written on a slip
 * over the book, shown at the top of the left page in the DM's hand, found by the search. Kept on
 * the device with the book's state (the state file carries it); never on the TV.
 */
export const NOTE_MAX = 2000;

const keyOf = (campaign: Campaign): string => `notes:${campaign.id}`;

export const notesOf = (campaign: Campaign): Notes => store.get<Notes>(keyOf(campaign), {});

export function writeNote(campaign: Campaign, leaf: Leaf, text: string): Notes {
  const clean = text.replace(/\r\n/g, '\n').trim().slice(0, NOTE_MAX);
  const key = leafKey(leaf);
  const kept = Object.entries(notesOf(campaign)).filter(([k]) => k !== key);
  const next = Object.fromEntries(clean ? [...kept, [key, clean]] : kept);
  store.set(keyOf(campaign), next);
  if (clean) write(campaign, 'note', `${whereOf(campaign, leaf)}: ${clean}`.slice(0, 120));
  return next;
}

/** The note on a spread, as the slip at the top of its left page; nothing when there is none. */
export function marginMarkup(campaign: Campaign, leaf: Leaf): string {
  const note = notesOf(campaign)[leafKey(leaf)];
  if (!note) return '';
  return h`<aside class="margin-note" aria-label="Ваша заметка">
    <button type="button" class="margin-edit" data-act="note" aria-label="Изменить заметку">${icon('pen')}</button>
    ${note.split('\n').map((line) => h`<p>${line}</p>`)}
  </aside>`.text;
}

/**
 * The slip to write a note on: opened by «Заметка» in the folio or the pen on a note. Escape or
 * «Отмена» leaves the note as it was; an emptied note is taken off.
 */
export function openNoteEditor(
  dm: HTMLElement,
  campaign: Campaign,
  leaf: Leaf,
  done: () => void,
  opener: HTMLElement | null,
): void {
  dm.querySelector('.note-editor')?.remove();
  const note = notesOf(campaign)[leafKey(leaf)] ?? '';
  const layer = document.createElement('div');
  layer.className = 'book-overlay note-editor';
  layer.innerHTML =
    h`<div class="book-slip" role="dialog" aria-modal="true" aria-labelledby="note-title">
    <header class="slip-top"><div><span class="eyebrow">${whereOf(campaign, leaf)}</span><h3 id="note-title">Заметка на полях</h3></div>
      <button type="button" class="slip-x" data-note="cancel" aria-label="Закрыть">${icon('close')}</button></header>
    <label class="note-field"><span class="sr-only">Текст заметки</span><textarea maxlength="${NOTE_MAX}" rows="7" placeholder="Что важно помнить на этой странице: решения стола, имена, что отложили на потом">${note}</textarea></label>
    <p class="note-hint">Заметки видите только вы: на телевизор они не выходят, их находит поиск.</p>
    <div class="slip-actions">
      ${note ? h`<button type="button" class="paper-btn is-quiet is-hurt" data-note="drop">Убрать заметку</button>` : ''}
      <button type="button" class="paper-btn is-quiet" data-note="cancel">Отмена</button>
      <button type="button" class="paper-btn is-primary" data-note="save">Сохранить</button>
    </div>
  </div>`.text;
  const field = must<HTMLTextAreaElement>(layer, 'textarea');
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (opener?.isConnected) opener.focus();
    else dm.querySelector<HTMLElement>('[data-act="note"]')?.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      writeNote(campaign, leaf, field.value);
      close();
      done();
    }
  };
  layer.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-note]');
    if (!button && event.target !== layer) return;
    const what = button?.dataset['note'] ?? 'cancel';
    if (what === 'save') writeNote(campaign, leaf, field.value);
    if (what === 'drop') writeNote(campaign, leaf, '');
    close();
    if (what !== 'cancel') done();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}
