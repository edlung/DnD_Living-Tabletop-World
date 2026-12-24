/**
 * The sheet stays where it is when its head changes height. The head (`.player-head`) is in view all
 * the time: a line that comes into it — whose turn it is, the last roll — pushes the sheet down, and
 * a line that leaves pulls it up, at a moment the player does not choose. A finger that went down
 * before the change and comes up after it lands on nothing, and the press is lost (found 2026-12-21:
 * the book's turn word came between the two halves of a press).
 *
 * So the sheet scrolls by what it moved, in the same task as the change, while a finger is down or
 * the sheet was scrolled: nothing under the finger moves. A sheet that lies at its top with no finger
 * on it simply makes room. Whatever shows or hides a line in the head goes through here.
 */
let finger = false;
if (typeof window !== 'undefined') {
  const lifted = () => {
    finger = false;
  };
  window.addEventListener(
    'pointerdown',
    () => {
      finger = true;
    },
    { capture: true, passive: true },
  );
  for (const end of ['pointerup', 'pointercancel', 'blur'])
    window.addEventListener(end, lifted, { capture: true, passive: true });
}

/** Does it now, or once the finger that is on the glass has made its press. */
export function whenLifted(act: () => void): void {
  if (finger) window.addEventListener('pointerup', () => window.setTimeout(act, 0), { once: true });
  else act();
}

export function steadyHead(root: HTMLElement, change: () => void): void {
  const sheet = root.querySelector<HTMLElement>('.sheet');
  const before = sheet?.getBoundingClientRect().top ?? 0;
  const scrolled = (sheet?.scrollTop ?? 0) > 0;
  change();
  const moved = (sheet?.getBoundingClientRect().top ?? 0) - before;
  if (sheet && (finger || scrolled) && Math.abs(moved) >= 0.5) sheet.scrollTop += moved;
}

/** Brings a part of the sheet into view; the face hears it first and opens the page it is on. */
export function bring(part: Element, block: ScrollLogicalPosition = 'start'): void {
  part.dispatchEvent(new CustomEvent('ltw-bring', { bubbles: true }));
  part.scrollIntoView({ block });
}
