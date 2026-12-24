import { leafKey } from '../../dm/find.ts';
import { NOTE_MAX, notesOf, writeNote } from '../../dm/margin.ts';
import { h, type Html } from '../../html.ts';
import { sign } from '../kit.ts';
import { growNote } from '../view.ts';

export { growNote };
import { leafAt, type Desk } from './desk.ts';
import { brawlNamed } from './brawl.ts';
import { toldSum } from './check.ts';
import { guestTyped } from './guest.ts';
import { postcardWritten } from './own-words.ts';

/** A note on a person of the story: another name at this table, what the heroes promised them. */
export function personNote({ campaign }: Desk, person: string): Html {
  const index = campaign.people.findIndex((x) => x.key === person);
  const text = notesOf(campaign)[leafKey({ kind: 'people', index })] ?? '';
  return h`<label class="own-note" data-k="own-person-${person}">${sign('quill')}<span class="sr">Ваша заметка об этом человеке</span><textarea data-own data-note data-person="${index}" rows="1" maxlength="${NOTE_MAX}" placeholder="Ваша заметка: как его зовут за вашим столом, что ему обещали" spellcheck="false">${text}</textarea></label>`;
}

export function ownNote(desk: Desk): Html {
  const key = leafKey(leafAt(desk));
  const text = notesOf(desk.campaign)[key] ?? '';
  return h`<label class="own-note" data-k="own-${key}">${sign('quill')}<span class="sr">Ваша заметка к этой странице</span><textarea data-own data-note rows="1" maxlength="${NOTE_MAX}" placeholder="Ваша заметка" spellcheck="false">${text}</textarea></label>`;
}

/** Keeps the note when the pen leaves it. */
export function keepNote(desk: Desk, field: HTMLTextAreaElement): void {
  const { person } = field.dataset;
  const leaf =
    person === undefined ? leafAt(desk) : ({ kind: 'people', index: Number(person) } as const);
  if ((notesOf(desk.campaign)[leafKey(leaf)] ?? '') !== field.value.trim())
    writeNote(desk.campaign, leaf, field.value);
}

/**
 * Listens to what the master writes on a page: a field grows with its words and is kept when the pen
 * leaves it; Enter in a one-line form is the form's own press.
 */
export function bindNotes(root: HTMLElement, desk: Desk, draw: () => void): () => void {
  const field = (event: Event): HTMLTextAreaElement | null =>
    event.target instanceof HTMLTextAreaElement && event.target.closest('.own-note')
      ? event.target
      : null;
  const onInput = (event: Event) => {
    const at = field(event);
    if (at) growNote(at);
    if (event.type === 'input') guestTyped(desk, event.target);
    if (
      event.target instanceof HTMLTextAreaElement &&
      (event.target.dataset['guest'] ?? event.target.dataset['grow']) !== undefined
    )
      growNote(event.target);
  };
  const onLeave = (event: Event) => {
    if (
      postcardWritten(desk, event.target) ||
      toldSum(desk, event.target) ||
      brawlNamed(desk, event.target)
    ) {
      draw();
      return;
    }
    const at = field(event);
    if (at?.hasAttribute('data-note')) keepNote(desk, at);
  };
  const onSubmit = (event: Event) => {
    event.preventDefault();
    (event.target as HTMLElement).querySelector<HTMLElement>('[data-act]')?.click();
  };
  /** Enter ends one sentence of the master's, however many lines it takes. */
  const onEnter = (event: KeyboardEvent) => {
    const at = event.target;
    if (event.key !== 'Enter' || event.shiftKey || !(at instanceof HTMLTextAreaElement)) return;
    if (at.dataset['grow'] === undefined) return;
    event.preventDefault();
    at.closest('form')?.querySelector<HTMLElement>('[data-act]')?.click();
  };
  root.addEventListener('keydown', onEnter);
  root.addEventListener('submit', onSubmit);
  root.addEventListener('input', onInput);
  root.addEventListener('focusin', onInput);
  root.addEventListener('change', onLeave);
  // A page that waited for something of another book is drawn once it is here.
  root.addEventListener('ltw-redraw', draw);
  return () => {
    root.removeEventListener('keydown', onEnter);
    root.removeEventListener('submit', onSubmit);
    root.removeEventListener('input', onInput);
    root.removeEventListener('focusin', onInput);
    root.removeEventListener('change', onLeave);
    root.removeEventListener('ltw-redraw', draw);
  };
}
