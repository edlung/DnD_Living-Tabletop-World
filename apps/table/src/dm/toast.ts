import { h } from '../html.ts';

/** `ms`: how long it stays; six seconds when nothing is said. */
export type Toast = (
  text: string,
  action?: { label: string; run: () => void },
  ms?: number,
) => void;

/** The book's short messages at its foot: six seconds each, with one thing to do at most. */
export const toaster =
  (toasts: HTMLElement): Toast =>
  (text, action, ms = 6000) => {
    const item = document.createElement('div');
    item.className = 'toast';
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
