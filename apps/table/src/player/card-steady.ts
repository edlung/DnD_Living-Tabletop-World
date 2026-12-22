/**
 * The card stays where it is when its head changes height. The head (`.player-head`) is in view all
 * the time and stands in the page's flow: a line that comes into it — whose turn it is, the last
 * roll — pushes the whole card down, and a line that leaves pulls it up, at a moment the player
 * does not choose. A press on its way then lands on another control; a finger that went down before
 * the change and comes up after it lands on none at all, and the press is lost (found 2026-12-21 in
 * `tests/table/fight-phone.spec.ts`: the book's turn word came between the two halves of a press).
 *
 * So the page scrolls by what the card moved, in the same task as the change: nothing moves on the
 * screen, the new line lies over the top of what was in view, and the player scrolls back to it as
 * to anything else under the head. The card's own place is measured, not the head's height: a
 * browser that anchors the scroll by itself has then moved nothing, and nothing is added to it.
 * Whatever shows or hides a line in the head goes through here.
 */
export function steadyHead(root: HTMLElement, change: () => void): void {
  const card = root.querySelector<HTMLElement>('.sheet');
  const before = card?.getBoundingClientRect().top ?? 0;
  change();
  const moved = (card?.getBoundingClientRect().top ?? 0) - before;
  if (Math.abs(moved) >= 0.5) window.scrollBy(0, moved);
}
