import { h } from '../html.ts';
import { steadyHead } from './card-steady.ts';

/**
 * A question of the master's book to the player, asked on the sheet's own paper in its head, where the
 * master's other words come; the browser's own box is of another book. The newest question takes the
 * place of an older one, which then stays unanswered.
 */
export function askAgree(
  root: HTMLElement,
  words: string,
  yes: string,
  no: string,
): Promise<boolean> {
  root.querySelector('.agree-notice')?.remove();
  const slip = document.createElement('div');
  slip.className = 'hand-notice agree-notice';
  slip.setAttribute('role', 'alertdialog');
  slip.setAttribute('aria-label', words);
  slip.innerHTML =
    h`<p>${words}</p><div class="hand-notice-row"><button type="button" class="is-main" data-agree="yes">${yes}</button><button type="button" data-agree="no">${no}</button></div>`.text;
  return new Promise((answer) => {
    slip.addEventListener('click', (event) => {
      const said = (event.target as Element).closest<HTMLElement>('[data-agree]')?.dataset['agree'];
      if (!said) return;
      steadyHead(root, () => {
        slip.remove();
      });
      answer(said === 'yes');
    });
    steadyHead(root, () => {
      root.querySelector('.player-head')?.append(slip);
    });
  });
}
