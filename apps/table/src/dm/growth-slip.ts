import type { Campaign } from '../data.ts';
import { h, icon, must } from '../html.ts';
import { lostWords, type Refusal, type Writing } from '../growth/rows.ts';
import { rowsOf } from '../growth/store.ts';
import { MEMO_MAX, type GrowthRows } from '../growth/types.ts';
import { askingFor, lastWritten, REFUSED } from '../growth/words.ts';

/**
 * The slip over the DM's book to write down a step of a hero's path, and the one that asks before
 * the last record is taken off (ADR 0114) — the note's slip, with the book's question on it.
 * Escape, «Отмена» and a press beside it close it and change nothing; what was typed, and what was
 * taken back, is kept for the next time until the page is left.
 */
const drafts = new Map<string, string>();
const draftKey = (campaign: Campaign, what: Writing): string =>
  `${campaign.id}:${JSON.stringify(what)}`;

/** The words that went with a step back, or with another device's newer record, wait as drafts. */
export function keepDrafts(campaign: Campaign, before: GrowthRows, after: GrowthRows): void {
  for (const { what, text } of lostWords(before, after)) drafts.set(draftKey(campaign, what), text);
}

interface Slip {
  readonly dm: HTMLElement;
  readonly campaign: Campaign;
  /** Closed: the focus goes back to where the press was. */
  readonly closed: () => void;
}

function open(dm: HTMLElement, markup: string, closed: () => void) {
  dm.querySelector('.growth-editor')?.remove();
  const layer = document.createElement('div');
  layer.className = 'book-overlay note-editor growth-editor';
  layer.innerHTML = markup;
  const onKey = (event: KeyboardEvent) => {
    // The book was left with the slip open: the next screen's keys are its own.
    if (!layer.isConnected) window.removeEventListener('keydown', onKey, true);
    else if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
      layer.querySelector<HTMLElement>('.is-primary')?.click();
  };
  const close = () => {
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    closed();
  };
  layer.addEventListener('click', (event) => {
    if (event.target === layer || (event.target as Element).closest('[data-slip="cancel"]'))
      close();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  return { layer, close };
}

/** `save` takes the words and answers why not, or null when they are kept. */
export function openWriting(
  { dm, campaign, closed }: Slip,
  what: Writing,
  save: (text: string) => Refusal | null,
): void {
  const growth = campaign.growth;
  const asking = growth ? askingFor(campaign, growth, rowsOf(campaign), what) : null;
  if (!asking) return;
  const draft = draftKey(campaign, what);
  const { layer, close } = open(
    dm,
    h`<form class="book-slip growth-slip" role="dialog" aria-modal="true" aria-labelledby="growth-title">
    <header class="slip-top"><div><span class="eyebrow">${'hero' in what ? 'Путь героя' : 'Уговор'}</span><h3 id="growth-title">${asking.title}</h3></div>
      <button type="button" class="slip-x" data-slip="cancel" aria-label="Закрыть">${icon('close')}</button></header>
    <p class="growth-cue">${asking.cue}</p>
    ${asking.spends ? h`<p class="growth-spend">Отмечайте, когда ход уже сыгран: он один на всё приключение.</p>` : ''}
    <label class="note-field"><span>${asking.ask}</span><textarea rows="4" maxlength="${MEMO_MAX}" aria-describedby="growth-say">${drafts.get(draft) ?? ''}</textarea></label>
    <p class="growth-say" id="growth-say" role="status"></p>
    <div class="slip-actions">
      <button type="button" class="paper-btn is-quiet" data-slip="cancel">Отмена</button>
      <button type="submit" class="paper-btn is-primary">${asking.save}</button>
    </div>
  </form>`.text,
    closed,
  );
  const field = must<HTMLTextAreaElement>(layer, 'textarea');
  const say = must<HTMLElement>(layer, '.growth-say');
  field.addEventListener('input', () => {
    drafts.set(draft, field.value);
    say.textContent = '';
    field.removeAttribute('aria-invalid');
  });
  layer.addEventListener('submit', (event) => {
    event.preventDefault();
    const refused = save(field.value);
    if (refused) {
      say.textContent = REFUSED[refused];
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    drafts.delete(draft);
    close();
  });
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}

export function openTakeBack(
  { dm, campaign, closed }: Slip,
  what: { readonly hero: string } | { readonly pair: string },
  drop: () => void,
): void {
  const growth = campaign.growth;
  const words = growth ? lastWritten(campaign, growth, rowsOf(campaign), what) : null;
  if (!words) return;
  const { layer, close } = open(
    dm,
    h`<div class="book-slip growth-slip" role="dialog" aria-modal="true" aria-labelledby="growth-title">
    <header class="slip-top"><div><span class="eyebrow">${'hero' in what ? 'Путь героя' : 'Уговор'}</span><h3 id="growth-title">Убрать запись?</h3></div>
      <button type="button" class="slip-x" data-slip="cancel" aria-label="Закрыть">${icon('close')}</button></header>
    <blockquote class="growth-quote">${words}</blockquote>
    <p class="growth-cue">Путь вернётся на шаг назад — и здесь, и на карточке игрока.</p>
    <div class="slip-actions">
      <button type="button" class="paper-btn is-quiet" data-slip="cancel">Оставить</button>
      <button type="button" class="paper-btn is-hurt" data-slip="drop">Убрать</button>
    </div>
  </div>`.text,
    closed,
  );
  must<HTMLElement>(layer, '[data-slip="drop"]').addEventListener('click', () => {
    drop();
    close();
  });
  must<HTMLElement>(layer, '.slip-actions [data-slip="cancel"]').focus();
}
