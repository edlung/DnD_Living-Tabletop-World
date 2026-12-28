/**
 * A hero's QR code across the whole screen (offline Stage 1220): the DM turns the tablet to the
 * player. Moved out of `book.ts` in offline Stage 1370; a press or Escape closes it.
 */
/** `here`: whether the player's phone has come; the code is put away by itself then. */
export function showBigCode(
  dm: HTMLElement,
  target: HTMLElement,
  here: () => boolean = () => false,
): void {
  // The DM turns the tablet to the player: the hero's code across the whole screen.
  // From the code itself, or from the hero's portrait and «Код игроку» at the head of the page
  // (playtest 2026-12-09, finding 21: the small code and «Показать крупно» were below the fold).
  const svg =
    target.querySelector('svg.qr') ?? target.closest('.hero-page')?.querySelector('svg.qr');
  if (!svg) return;
  const layer = document.createElement('div');
  layer.className = 'qr-overlay';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-label', `Код героя ${target.dataset['name'] ?? ''}`);
  const big = svg.cloneNode(true) as SVGElement;
  big.setAttribute('class', 'qr is-big');
  const name = document.createElement('p');
  name.textContent = target.dataset['name'] ?? '';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'qr-close';
  close.textContent = 'Закрыть';
  layer.append(big, name, close);
  const came = here();
  const watch = window.setInterval(() => {
    if (!layer.isConnected || (!came && here())) shut();
  }, 500);
  const shut = () => {
    window.clearInterval(watch);
    layer.remove();
    window.removeEventListener('keydown', onEsc);
    target.focus();
  };
  const onEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') shut();
  };
  layer.addEventListener('click', shut);
  window.addEventListener('keydown', onEsc);
  dm.append(layer);
  close.focus();
}
