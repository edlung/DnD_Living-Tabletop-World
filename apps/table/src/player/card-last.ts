import type { RollResult } from '../roll.ts';
import { steadyHead } from './card-steady.ts';
import { sum } from './throw-math.ts';

/**
 * The card's last roll as a line in its head (playtest 2026-12-09, finding 1): the throw now goes
 * by itself a few seconds after the dice are still, as the TV's does, and the result stays here —
 * what was rolled, the total and its sum — until the next roll or for two minutes.
 */
export const THROW_HOLD_MS = 3500;
const STAYS_MS = 120_000;

export function lastRoll(root: HTMLElement): (title: string, result: RollResult) => void {
  const line = root.querySelector<HTMLElement>('.last-roll');
  let timer = 0;
  const away = () => {
    window.clearTimeout(timer);
    steadyHead(root, () => {
      if (line) line.hidden = true;
    });
  };
  line?.addEventListener('click', away);
  return (title, result) => {
    if (!line) return;
    window.clearTimeout(timer);
    // The line stands in the card's head: the card under it must not move when it comes or goes.
    steadyHead(root, () => {
      line.hidden = false;
      line.dataset['natural'] = result.natural ?? '';
      line.innerHTML = '';
      const what = document.createElement('span');
      what.textContent = title;
      const total = document.createElement('b');
      total.textContent = String(result.total);
      const how = document.createElement('small');
      // One die and nothing to add: the number says it all.
      how.textContent = result.dice.length === 1 && !result.modifier ? '' : sum(result);
      line.append(what, total, how);
      line.title = 'Коснитесь, чтобы убрать';
    });
    timer = window.setTimeout(away, STAYS_MS);
  };
}

/** What the throw's caption says: «Сила» large and «проверка» small, as Astra's sheet does. */
export function caption(label: string): { title: string; kind: string } {
  if (/^к\d+$/.test(label)) return { title: 'Бросок кубиков', kind: '' };
  const [first, second] = label.split(': ');
  if (!second || !first) return { title: label, kind: '' };
  return first === 'Проверка' || first === 'Спасбросок'
    ? { title: second, kind: first.toLowerCase() }
    : { title: first, kind: second };
}
