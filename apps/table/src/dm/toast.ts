import { h } from '../html.ts';

export type Toast = (text: string, action?: { label: string; run: () => void }) => void;

/** The book's short messages at its foot: six seconds each, with one thing to do at most. */
export const toaster =
  (toasts: HTMLElement): Toast =>
  (text, action) => {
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
    }, 6000);
  };
