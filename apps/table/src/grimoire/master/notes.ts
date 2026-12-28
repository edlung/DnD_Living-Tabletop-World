import { leafKey, whereOf } from '../../dm/find.ts';
import type { Leaf } from '../../dm/leaves.ts';
import { NOTE_MAX, notesOf, writeNote } from '../../dm/margin.ts';
import { h, raw, type Html } from '../../html.ts';
import { ink, sign } from '../kit.ts';
import { growNote } from '../view.ts';

export { growNote };
import { leafAt, type Desk } from './desk.ts';
import { toldDie } from './bag.ts';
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

/** Every note of the master's, each a way back to its page: in the contents, under the evenings. */
export function notesList({ campaign, leaves }: Desk): Html {
  const notes = Object.entries(notesOf(campaign)).filter(([, text]) => text.trim());
  if (!notes.length) return raw('');
  const rows = notes.flatMap(([key, text]) => {
    const [kind, n] = key.split(':');
    const person = kind === 'people' ? campaign.people[Number(n)] : undefined;
    const to = leaves.findIndex((leaf) => leafKey(leaf) === key);
    const leaf = leaves[to];
    if (!person && !leaf) return [];
    const way = person
      ? { act: 'g-person', data: { key: person.key } }
      : { act: 'g-go', data: { to } };
    const where = person ? person.name : leaf ? whereOf(campaign, leaf) : '';
    return [
      h`<li data-k="note-${key}">${ink(way, where, { key })}<p>${text.length > 120 ? `${text.slice(0, 117)}…` : text}</p></li>`,
    ];
  });
  return h`<details class="my-notes" data-k="my-notes"><summary>Ваши заметки: ${rows.length}</summary><ul>${rows}</ul></details>`;
}
/** Whether the master wrote something on this spread. */
export const hasNote = ({ campaign }: Desk, leaf: Leaf | undefined): boolean =>
  leaf !== undefined && Boolean(notesOf(campaign)[leafKey(leaf)]?.trim());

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
  if ((notesOf(desk.campaign)[leafKey(leaf)] ?? '') === field.value.trim()) return;
  writeNote(desk.campaign, leaf, field.value);
  // Said beside it, for a moment: a note that says nothing looks lost.
  const label = field.closest('.own-note');
  label?.setAttribute('data-live-kept', '');
  window.setTimeout(() => label?.removeAttribute('data-live-kept'), 2500);
}

/** Four numbers said in a row: Enter writes one and waits in the next line, or presses the list's own key. */
function nextField(root: HTMLElement, at: HTMLInputElement): boolean {
  const kind = ['told', 'init'].find((name) => at.dataset[name] !== undefined);
  if (!kind) return false;
  const lines = [...root.querySelectorAll<HTMLInputElement>(`[data-${kind}]`)].filter(
    (x) => x.offsetWidth > 0,
  );
  const next = lines[lines.indexOf(at) + 1]?.dataset[kind];
  // Leaving the field writes it, and the page is drawn anew.
  at.blur();
  if (next !== undefined)
    root
      .querySelector<HTMLInputElement>(`[data-${kind}="${next}"]`)
      ?.focus({ preventScroll: true });
  else if (kind === 'init')
    root.querySelector<HTMLElement>('[data-act="fight-order-set"]')?.click();
  return true;
}

/**
 * Listens to what the master writes on a page: a field grows with its words and is kept when the pen
 * leaves it; Enter in a one-line form is the form's own press.
 */
export function bindNotes(
  root: HTMLElement,
  desk: Desk,
  draw: () => void,
  say: (text: string) => void,
): () => void {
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
      toldDie(desk, event.target, say) ||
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
    if (event.key === 'Enter' && at instanceof HTMLInputElement && nextField(root, at)) {
      event.preventDefault();
      return;
    }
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
