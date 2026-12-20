import { h, type Html } from '../html.ts';

/**
 * The card's jumps (offline Stage 1560): a row under the card's header that stays in view and
 * takes the player to a part of the long card with one press — the attacks, the spells, the class
 * features, the checks, the belongings, the hero's path. A part the hero does not have (no spells, no features)
 * shows no jump. The head's height is told to the styles (`--head-h`), so that a part lands under
 * the head and not behind it. The jumps stand on one line when their words fit it, and in even rows
 * when the device's font is wider (a Linux font, an Android maker's, larger text): a jump never hides
 * past the row's edge.
 */
const PARTS: readonly (readonly [string, string, string])[] = [
  ['attacks', 'Атаки', '.panel.attacks'],
  ['magic', 'Магия', '.panel.spell-book'],
  ['features', 'Умения', '.panel.features'],
  ['checks', 'Проверки', '.panel.checks'],
  ['things', 'Вещи', '.panel.purse'],
  ['path', 'Путь', '.panel.growth'],
];

export function jumpsNav(): Html {
  return h`<nav class="card-jumps" aria-label="Разделы карточки">${PARTS.map(
    ([part, word]) => h`<button type="button" data-jump="${part}">${word}</button>`,
  )}</nav>`;
}

export function bindJumps(root: HTMLElement): () => void {
  const head = root.querySelector<HTMLElement>('.player-head');
  const nav = root.querySelector<HTMLElement>('.card-jumps');
  const partOf = (part: string | undefined): HTMLElement | null => {
    const found = PARTS.find(([key]) => key === part);
    return found ? root.querySelector<HTMLElement>(found[2]) : null;
  };
  const paint = () => {
    for (const button of root.querySelectorAll<HTMLElement>('[data-jump]'))
      button.hidden = partOf(button.dataset['jump']) === null;
  };
  // The row wraps when the words do not fit one line; wrapped, it is set in rows of equal columns.
  const fit = () => {
    if (!nav) return;
    nav.classList.remove('is-rows');
    const shown = [...nav.querySelectorAll<HTMLElement>('button:not([hidden])')];
    const top = shown[0]?.offsetTop;
    if (!shown.some((button) => button.offsetTop !== top)) return;
    nav.style.setProperty('--jump-columns', String(Math.ceil(shown.length / 2)));
    nav.classList.add('is-rows');
  };
  const measure = () => {
    fit();
    if (head) root.style.setProperty('--head-h', `${String(Math.ceil(head.offsetHeight))}px`);
  };
  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-jump]');
    const part = button ? partOf(button.dataset['jump']) : null;
    if (!part) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    part.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  paint();
  measure();
  const watch = typeof ResizeObserver === 'undefined' || !head ? null : new ResizeObserver(measure);
  if (watch && head) watch.observe(head);
  root.addEventListener('click', onClick);
  return () => {
    watch?.disconnect();
    root.removeEventListener('click', onClick);
  };
}
