import { mapLine, wordsAt, write } from '../../story/edit.ts';
import { keepOwnBook, onOwnBook } from '../../story/keep.ts';
import type { OwnBook } from '../../story/types.ts';
import { keepStory } from '../keep.ts';
import type { Desk } from '../master/desk.ts';
import { growNote } from '../view.ts';
import { chooseCompany } from './binding.ts';
import { PORTION } from './picker.ts';
import { remake, rewrite, storyOf } from './state.ts';

/**
 * Every word as it is written (ADR 0124): kept half a second after the hand stops, on the page when the
 * pen leaves the line. A redraw never touches a field that is being written in.
 */
interface Page {
  readonly draw: () => void;
  /** The browser had no room for the last words. */
  readonly full: () => void;
  readonly change: (make: (book: OwnBook) => OwnBook) => boolean;
}
export interface Fields {
  /** Writes down what is under the pen, without touching the page. */
  readonly settle: () => void;
  /** Where the pen goes once the page is drawn. */
  readonly lead: (address: string) => void;
  /** After every drawing: fields as tall as their words, and what was brought back in its place. */
  readonly drawn: () => void;
  readonly stop: () => void;
}
const SOON_MS = 500;
/** What was taken from the library is kept for an evening without a network, once the pen rests. */
const REST_MS = 4000;

export function bindFields(root: HTMLElement, desk: Desk, { draw, full, change }: Page): Fields {
  const { ui, campaign } = desk;
  let waits: {
    readonly address: string;
    readonly field: HTMLInputElement | HTMLTextAreaElement;
  } | null = null;
  let timer = 0;
  let next: string | null = null;
  const settle = () => {
    window.clearTimeout(timer);
    if (!waits) return;
    const { address, field } = waits;
    waits = null;
    const book = storyOf(desk);
    if (!book || wordsAt(book, address) === field.value) return;
    const changed = write(book, address, field.value);
    if (changed !== book && !rewrite(desk, changed)) full();
  };

  const fieldOf = (target: EventTarget | null) =>
    (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
    target.dataset['pen']
      ? { address: target.dataset['pen'], field: target }
      : null;
  const onInput = (event: Event) => {
    const at = fieldOf(event.target);
    if (at) {
      if (at.field instanceof HTMLTextAreaElement) growNote(at.field);
      waits = at;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Kept as it is written; the page itself is drawn when the pen leaves the line.
        const book = storyOf(desk);
        if (!waits || !book) return;
        if (!keepOwnBook(write(book, waits.address, waits.field.value))) full();
        // The page beside follows the hand: a letter is seen as it will lie on the table.
        else draw();
      }, SOON_MS);
      return;
    }
    const find = event.target;
    if (find instanceof HTMLInputElement && find.hasAttribute('data-pen-find') && ui.pen?.pick) {
      ui.pen.pick.words = find.value.trim();
      ui.pen.pick.most = PORTION;
      draw();
    }
  };
  const onChange = (event: Event) => {
    const at = event.target;
    if (at instanceof HTMLSelectElement && at.hasAttribute('data-pen-company')) {
      chooseCompany(desk, at.value, change);
      return;
    }
    if (at instanceof HTMLInputElement && at.dataset['penFoe']) {
      const [line = '', foe = ''] = at.dataset['penFoe'].split('/');
      const name = at.value.replace(/\s+/g, ' ').trim();
      if (name)
        change((x) =>
          mapLine(x, line, (one) =>
            one.war
              ? {
                  ...one,
                  war: {
                    ...one.war,
                    foes: one.war.foes.map((f) => (f.key === foe ? { ...f, name } : f)),
                  },
                }
              : one,
          ),
        );
      draw();
      return;
    }
    if (!fieldOf(at)) return;
    settle();
    // What was kept while it was being written is on the page only now.
    const book = storyOf(desk);
    if (book) rewrite(desk, { ...book });
    // The press that took the pen away comes first: a page redrawn under it would lose it.
    window.setTimeout(draw, 0);
  };
  const onFocus = (event: Event) => {
    const at =
      event.target instanceof Element ? event.target.closest<HTMLElement>('[data-line]') : null;
    if (!ui.pen || !at || !fieldOf(event.target)) return;
    const key = at.dataset['line'] ?? null;
    if (ui.pen.line === key && !ui.pen.pick) return;
    Object.assign(ui.pen, { line: key, pick: null });
    draw();
  };
  /** Enter in a line of one row goes on to the next field, as on paper. */
  const onKey = (event: KeyboardEvent) => {
    const at = fieldOf(event.target);
    if (!at || event.key !== 'Enter' || !at.field.hasAttribute('data-one')) return;
    event.preventDefault();
    const all = [...root.querySelectorAll<HTMLElement>('.leaf.l [data-pen]')];
    all[all.indexOf(at.field) + 1]?.focus();
  };
  let resting = 0;
  const keepSoon = () => {
    window.clearTimeout(resting);
    resting = window.setTimeout(() => {
      const book = storyOf(desk);
      if (book) void keepStory(book);
    }, REST_MS);
  };
  const offKeep = onOwnBook(campaign.id, (elsewhere) => {
    keepSoon();
    // Written in another window of this device: the pages here say the same.
    if (!elsewhere || waits) return;
    remake(desk);
    draw();
  });
  keepSoon();
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('keydown', onKey);
  window.addEventListener('pagehide', settle);

  return {
    settle,
    lead: (address) => {
      next = address;
    },
    drawn: () => {
      const book = storyOf(desk);
      if (!book) return;
      for (const field of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        '[data-pen]',
      )) {
        const words = wordsAt(book, field.dataset['pen'] ?? '');
        if (field !== document.activeElement && waits?.field !== field && field.value !== words)
          field.value = words;
        if (field instanceof HTMLTextAreaElement) growNote(field);
      }
      if (next === null) return;
      const at = root.querySelector<HTMLElement>(`[data-pen="${next}"]`);
      // On the other page of a book held one page at a time there is nothing to write in yet.
      if (!at?.offsetParent) return;
      next = null;
      at.focus({ preventScroll: true });
      at.scrollIntoView({ block: 'center' });
    },
    stop: () => {
      settle();
      offKeep();
      window.clearTimeout(resting);
      root.removeEventListener('input', onInput);
      root.removeEventListener('change', onChange);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('keydown', onKey);
      window.removeEventListener('pagehide', settle);
    },
  };
}
