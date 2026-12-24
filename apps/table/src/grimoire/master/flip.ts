import { pictures } from '../ready.ts';
import { pageSound } from '../sounds.ts';
import { copyOf } from '../world/still.ts';

/**
 * A page is turned: the old leaf rises, bends and falls on the other side with the new words on
 * its back. With reduced motion, or where one page fills the screen, the page just changes.
 */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const STRIPS = 7;
const MS = 820;
/** The longest a turn may take on a slow device. */
const MOST_MS = 1_500;
/** So long a leaf waits for the pictures on its back. */
const PICTURES_MS = 240;
let turning = false;

function copy(leaf: HTMLElement): HTMLElement {
  const made = copyOf(leaf);
  made.removeAttribute('data-k');
  made.setAttribute('aria-hidden', 'true');
  for (const node of made.querySelectorAll('[id]')) node.removeAttribute('id');
  return made;
}
/** The ribbon as it hangs now, to lie over the leaf that turns. */
function ribbonOf(spread: HTMLElement): HTMLElement | null {
  const hangs = spread.querySelector<HTMLElement>(':scope > .leaf .ribbon');
  if (!hangs?.offsetWidth) return null;
  const [on, of] = [hangs.getBoundingClientRect(), spread.getBoundingClientRect()];
  const made = hangs.cloneNode(true) as HTMLElement;
  made.classList.add('is-over');
  made.setAttribute('aria-hidden', 'true');
  made.style.left = `${String(on.left - of.left)}px`;
  made.style.top = `${String(on.top - of.top)}px`;
  made.style.width = `${String(on.width)}px`;
  made.style.height = `${String(on.height)}px`;
  return made;
}
const div = (name: string, style = ''): HTMLElement => {
  const made = document.createElement('div');
  made.className = name;
  made.style.cssText = style;
  return made;
};

export function flip(book: HTMLElement, forward: boolean, change: () => void): void {
  const spread = book.querySelector<HTMLElement>('.spread');
  const page = (side: 'l' | 'r') => spread?.querySelector<HTMLElement>(`:scope > .leaf.${side}`);
  const [l, r] = [page('l'), page('r')];
  if (!spread || !l || !r || calm.matches || turning || !l.offsetWidth || !r.offsetWidth) {
    change();
    return;
  }
  const [wasL, wasR] = [copy(l), copy(r)];
  const hung = ribbonOf(spread);
  change();
  const [nowL, nowR] = [copy(page('l') ?? l), copy(page('r') ?? r)];
  turning = true;
  pageSound();
  const w = r.offsetWidth;
  const h = r.offsetHeight;
  const air = div('turning');
  air.setAttribute('aria-hidden', 'true');
  air.inert = true;
  // Under the leaf that is on its way lies what stays to be seen until it has passed.
  const under = div(
    'under',
    `left:${forward ? '0' : String(w)}px;width:${String(w)}px;height:${String(h)}px`,
  );
  under.append(forward ? wasL : wasR);
  air.append(under);
  const [front, back] = forward ? [wasR, nowL] : [nowR, wasL];
  const wide = w / STRIPS;
  const strips: HTMLElement[] = [];
  let host = div('hinge', `left:${String(w)}px;height:${String(h)}px`);
  air.append(host);
  for (let i = 0; i < STRIPS; i += 1) {
    const strip = div(
      'strip',
      `left:${String(i ? wide : 0)}px;width:${String(wide + 0.6)}px;height:${String(h)}px`,
    );
    for (const [side, what, x] of [
      ['face-side', front, -i * wide],
      ['rear-side', back, -(STRIPS - 1 - i) * wide],
    ] as const) {
      const half = div(side);
      const shown = i === STRIPS - 1 ? what : copyOf(what);
      shown.style.cssText = `position:absolute;inset:auto;left:${String(x)}px;top:0;width:${String(w)}px;height:${String(h)}px;transform:none`;
      half.append(shown, document.createElement('i'));
      strip.append(half);
    }
    host.append(strip);
    strips.push(strip);
    host = strip;
  }
  spread.append(air);
  // The ribbon hangs over the fold while a leaf passes under it.
  const ribbon = hung ?? ribbonOf(spread);
  if (ribbon) spread.append(ribbon);
  // The clock runs only while the leaf is seen: a page that takes long to write (the first scene of
  // an evening, an old tablet) is turned all the same.
  let gone = 0;
  let last: number | null = null;
  let first: number | null = null;
  const step = (t: number) => {
    gone += last === null ? 0 : Math.min(48, Math.max(0, t - last));
    // A device too slow to show it is not made to wait for it.
    if (last !== null) first ??= t;
    if (first !== null && t - first > MOST_MS) gone = MS;
    last = t;
    const q = Math.min(1, gone / MS);
    const e = q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
    const p = forward ? e : 1 - e;
    const bend = Math.sin(p * Math.PI) * (forward ? 1 : -1);
    strips.forEach((strip, i) => {
      // The free edge lags behind the hand near the spine.
      const a = i ? bend * (7 + i * 1.1) : -180 * p - bend * 26;
      strip.style.transform = `rotateY(${String(a)}deg)`;
      strip.style.setProperty('--dark', String(Math.sin(p * Math.PI) * (0.03 + i * 0.014)));
    });
    if (q < 1) {
      requestAnimationFrame(step);
      return;
    }
    air.remove();
    ribbon?.remove();
    turning = false;
  };
  step(performance.now());
  last = null;
  // The old leaves lie over the new ones until the pictures of these have come.
  const coming = [nowL, nowR].flatMap((leaf) =>
    [...leaf.querySelectorAll('img')].filter((image) => !image.complete).map((image) => image.src),
  );
  void pictures(coming, PICTURES_MS).then(() => {
    requestAnimationFrame(step);
  });
}
