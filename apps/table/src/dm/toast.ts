import { h } from '../html.ts';

/** `ms`: how long it stays; six seconds when nothing is said. */
export type Toast = (
  text: string,
  action?: { label: string; run: () => void },
  ms?: number,
) => void;

/** What the notices offered was done another way: they go. */
export function hushToasts(): void {
  for (const old of document.querySelectorAll('.toasts .toast')) old.remove();
}

/**
 * The book's short messages at its foot: six seconds each, with one thing to do at most. A plain one gives
 * way to the next, so that they never pile up over the page; one with something to press stays its time.
 */
export const toaster =
  (toasts: HTMLElement): Toast =>
  (text, action, ms = 6000) => {
    // One of each kind at a time: the last word, and the last thing to press.
    for (const old of toasts.querySelectorAll('.toast'))
      if (old.classList.contains('is-plain') === !action) old.remove();
    const item = document.createElement('div');
    item.className = action ? 'toast' : 'toast is-plain';
    item.innerHTML =
      h`<span>${text}</span>${action ? h`<button type="button">${action.label}</button>` : ''}`.text;
    item.querySelector('button')?.addEventListener('click', () => {
      action?.run();
      item.remove();
    });
    toasts.append(item);
    window.setTimeout(() => {
      item.remove();
    }, ms);
  };
