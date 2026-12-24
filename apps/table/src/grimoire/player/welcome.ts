import { h, must, store, type Html } from '../../html.ts';
import { sign } from '../kit.ts';

/**
 * The player's first minute: three lines in the master's hand over the first page of the sheet,
 * once on a device; and a candle by the hero's name that burns while the table hears this phone.
 */
const KEY = 'grimoire:player-learnt';

export const welcome = (): Html =>
  store.get<boolean>(KEY, false)
    ? h``
    : h`<aside class="p-welcome" aria-label="Как пользоваться листом"><p>Подчёркнутые слова бросают кость, и она летит на стол у всех на виду.</p><p>Склянка справа: ваши хиты. Коснитесь её, когда ранят или вылечат.</p><p>Позовёт мастер на проверку, телефон сам скажет, что бросить.</p><div><button type="button" class="ink" data-welcome><span>Понятно</span></button><button type="button" class="ink" data-p="sheet" data-sheet="help"><span>Как вообще играть</span></button></div></aside>`;

export const seatLight = (): Html =>
  h`<p class="p-seat" role="status">${sign('candle')}<span></span></p>`;

const SAID: Readonly<Record<string, string>> = {
  ok: 'за столом',
  closed: 'мастер ещё не за столом',
  down: 'стол не слышит',
};

export function bindWelcome(root: HTMLElement): () => void {
  const words = must<HTMLElement>(root, '.p-seat span');
  const say = () => {
    const link = root.dataset['link'];
    words.textContent = link === undefined ? 'лист без стола' : (SAID[link] ?? 'ищу стол…');
  };
  say();
  const watch = new MutationObserver(say);
  watch.observe(root, { attributes: true, attributeFilter: ['data-link'] });
  const onClick = (event: MouseEvent) => {
    const at = event.target instanceof Element ? event.target : null;
    if (!at?.closest('[data-welcome]')) return;
    store.set(KEY, true);
    root.querySelector('.p-welcome')?.remove();
  };
  root.addEventListener('click', onClick);
  return () => {
    watch.disconnect();
    root.removeEventListener('click', onClick);
  };
}
