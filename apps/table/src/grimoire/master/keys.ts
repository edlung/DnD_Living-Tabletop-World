import type { Desk } from './desk.ts';
import { turning } from './flip.ts';

/** What the keys do while the book lies open; the reminder («Памятка») names them. */
export interface KeyDeeds {
  readonly next: () => void;
  readonly turn: (step: 1 | -1) => void;
  readonly show: () => void;
  readonly back: () => void;
  readonly find: () => void;
  readonly help: () => void;
}

const NEXT = ['ArrowRight', 'PageDown'];
const BACK = ['ArrowLeft', 'PageUp'];
const PAD: Readonly<Record<string, string>> = { Backspace: 'back', Enter: 'ok' };

export function bindKeys(root: HTMLElement, desk: Desk, deeds: KeyDeeds): () => void {
  const onKey = (event: KeyboardEvent) => {
    const at = event.target instanceof Element ? event.target : document.body;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (at.closest('input, textarea, select, [data-token]')) {
      // The pen is put down by the same key everywhere.
      if (event.key === 'Escape' && at instanceof HTMLElement) at.blur();
      return;
    }
    if (root.querySelector('.book-overlay, .throw, .qr-overlay')) return;
    const { ui } = desk;
    // A number asked for in a fight is typed on the keyboard as well as on the page's own keys.
    const pad = ui.fight ? root.querySelector('.keypad') : null;
    const digit = PAD[event.key] ?? (/^\d$/.test(event.key) ? event.key : null);
    if (pad && digit !== null) {
      event.preventDefault();
      const key = digit === 'ok' ? pad.querySelector<HTMLElement>('.is-ok') : null;
      (key ?? pad.querySelector<HTMLElement>(`[data-key="${digit}"]`))?.click();
      return;
    }
    if (event.key === '?') {
      deeds.help();
      return;
    }
    if (event.key === '/') {
      event.preventDefault();
      deeds.find();
      return;
    }
    if (event.key === 'Escape') {
      deeds.back();
      return;
    }
    // An open sheet scrolls by the keys; the page under it does not turn unseen.
    if (ui.tab !== 'story' || ui.fight || ui.sheet !== null) return;
    // A key that is held leafs on page by page, not through the whole book at once.
    const step = NEXT.includes(event.key) ? 1 : BACK.includes(event.key) ? -1 : null;
    if (step !== null) {
      if (!event.repeat || !turning()) deeds.turn(step);
    }
    // A control in focus keeps these two for itself: a line that unfolds too, but the arrows turn the page.
    else if (at.closest('button, a, summary')) return;
    else if (event.key === 'Enter') deeds.next();
    else if (event.code === 'Space') {
      event.preventDefault();
      deeds.show();
    }
  };
  window.addEventListener('keydown', onKey);
  return () => {
    window.removeEventListener('keydown', onKey);
  };
}
