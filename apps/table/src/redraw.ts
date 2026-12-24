/**
 * A page drawn anew by a word from another device: on the phone a level, a name, a class, what the book
 * kept; in the book a name or a growth its player chose. It waits while the hands here are busy: an
 * open slip would close with what was written on it, a die in the air would vanish (found 2026-12-24,
 * in the first seconds after a phone opened its hero).
 */
const REST_MS = 2_500;
let typed = 0;
let waiting = 0;
if (typeof document !== 'undefined')
  document.addEventListener(
    'input',
    () => {
      typed = Date.now();
    },
    true,
  );

const slip = (): boolean =>
  document.querySelector('.player.has-sheet, .book-overlay, .throw, .bk-dice:not([hidden])') !==
  null;
const busy = (): boolean => slip() || Date.now() - typed < REST_MS;

let far = false;
const draw = (): void => {
  far = true;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  far = false;
};

/**
 * Taken when a page begins to be made ready, asked again when it is about to take the place of the
 * same page: the hands may have opened a slip meanwhile, and it must not close under them.
 */
export function handsMeanwhile(): () => boolean {
  const word = far;
  const open = slip();
  return () => (word ? busy() : !open && slip());
}

export function drawAnew(): void {
  window.clearInterval(waiting);
  if (!busy()) {
    draw();
    return;
  }
  waiting = window.setInterval(() => {
    if (busy()) return;
    window.clearInterval(waiting);
    draw();
  }, 250);
}
