import { h, type Html } from '../html.ts';
import { bring } from './card-steady.ts';

/**
 * A caster's first page is long: the spells stand between the attacks and what the class can do. A row
 * of jumps stays at its head and takes the player to a part with one press. A part the hero does not
 * have shows no jump. The diary has such a row too.
 */
type Parts = readonly (readonly [string, string, string])[];
const DEEDS: Parts = [
  ['attacks', 'Атаки', '.panel.attacks'],
  ['magic', 'Магия', '.panel.spell-book'],
  ['features', 'Умения', '.panel.features'],
  ['rests', 'Отдых', '.panel.rests'],
];
/** The diary holds the hero: who that is, what stays from before, what the player writes, what was, where to. */
const DIARY: Parts = [
  ['who', 'Кто вы', '.panel.story-of'],
  ['lasting', 'Прошлое', '.panel.lasting'],
  ['notes', 'Записи', '.panel.own-notes'],
  ['annals', 'Что было', '.panel.hero-annals'],
  ['path', 'Путь', '.growth'],
];
const PARTS: Parts = [...DEEDS, ...DIARY];

export const jumpsNav = (page: 'deeds' | 'diary' = 'deeds'): Html =>
  h`<nav class="p-jumps" aria-label="Части страницы">${(page === 'diary' ? DIARY : DEEDS).map(
    ([part, word]) => h`<button type="button" data-jump="${part}">${word}</button>`,
  )}</nav>`;

export function bindJumps(root: HTMLElement): () => void {
  const partOf = (part: string | undefined): HTMLElement | null => {
    const found = PARTS.find(([key]) => key === part);
    return found ? root.querySelector<HTMLElement>(found[2]) : null;
  };
  for (const button of root.querySelectorAll<HTMLElement>('[data-jump]'))
    button.hidden = partOf(button.dataset['jump']) === null;
  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-jump]');
    const part = button ? partOf(button.dataset['jump']) : null;
    if (part) bring(part);
  };
  root.addEventListener('click', onClick);
  return () => {
    root.removeEventListener('click', onClick);
  };
}
