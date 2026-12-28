import type { Html } from '../html.ts';

/**
 * A drawing laid over the page: markup is compared with what is there and only what differs is
 * changed, so canvases, fields and running motion live on between two states of the table.
 * `data-k` names a node that keeps its place in a list; `data-own` marks a node that looks after
 * its own inside (a canvas, a dice stage); attributes that begin with `data-live` are the page's.
 * What carries `data-live-over` lies over the page for a moment (a turning leaf) and is no part of the
 * markup: a page drawn again under it leaves it alone.
 */
const over = (node: Node): boolean =>
  node instanceof Element && node.hasAttribute('data-live-over');
const keyOf = (node: Node): string | null =>
  node instanceof Element ? (node.getAttribute('data-k') ?? (node.id || null)) : null;

function attributes(have: Element, want: Element): void {
  for (const { name, value } of [...want.attributes])
    if (have.getAttribute(name) !== value) have.setAttribute(name, value);
  const own = have.hasAttribute('data-own');
  for (const { name } of [...have.attributes]) {
    if (want.hasAttribute(name) || name.startsWith('data-live')) continue;
    // What the reader opened stays open, from the press itself: `toggle` is told of it later.
    if (name === 'open' && have instanceof HTMLDetailsElement) continue;
    if (!(own && name === 'style')) have.removeAttribute(name);
  }
}

function children(parent: Node, wanted: readonly ChildNode[]): void {
  const old = [...parent.childNodes].filter((node) => !over(node));
  const named = new Map<string, ChildNode>();
  for (const node of old) {
    const key = keyOf(node);
    if (key) named.set(key, node);
  }
  const used = new Set<ChildNode>();
  let at = 0;
  let after: ChildNode | null = null;
  for (const want of wanted) {
    const key = keyOf(want);
    let have: ChildNode | null = null;
    if (key) have = named.get(key) ?? null;
    else {
      for (let i = at; i < old.length; i += 1) {
        const node = old[i];
        if (!node || used.has(node) || keyOf(node) || node.nodeName !== want.nodeName) continue;
        have = node;
        at = i + 1;
        break;
      }
    }
    if (have && have.nodeName === want.nodeName && !used.has(have)) {
      used.add(have);
      same(have, want);
    } else have = want;
    const next: ChildNode | null = after ? after.nextSibling : parent.firstChild;
    if (next !== have) parent.insertBefore(have, next);
    after = have;
  }
  for (const node of old) if (!used.has(node)) node.remove();
}

function same(have: ChildNode, want: ChildNode): void {
  if (!(have instanceof Element) || !(want instanceof Element)) {
    if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue;
    return;
  }
  attributes(have, want);
  if (want.hasAttribute('data-own')) return;
  if (have instanceof HTMLInputElement || have instanceof HTMLTextAreaElement) return;
  children(have, [...want.childNodes]);
}

export function patch(root: Element, markup: Html): void {
  const holder = document.createElement('template');
  holder.innerHTML = markup.text;
  children(root, [...holder.content.childNodes]);
  // A picture still on its way stands on a ground of paper, not on the black of its frame.
  for (const image of root.querySelectorAll('img'))
    image.toggleAttribute('data-live-wait', !image.complete);
}

export const cx = (...names: readonly (string | false | null | undefined)[]): string =>
  names.filter(Boolean).join(' ');

/** Brings what a `<details>` opened into view; `patch` leaves an open one open. */
export function keepOpen(root: HTMLElement): void {
  root.addEventListener(
    'toggle',
    (event) => {
      const box = event.target;
      if (!(box instanceof HTMLDetailsElement)) return;
      const opened = box.open && !box.hasAttribute('data-live-open');
      box.toggleAttribute('data-live-open', box.open);
      const page = box.closest<HTMLElement>('.scroll');
      if (!page) return;
      // A fold at the foot of a page opens below its edge: what was asked for comes into view.
      if (opened) box.scrollIntoView({ block: 'nearest' });
      more(page);
    },
    true,
  );
}

/** Opens the fold that hides what the search found, and brings it into view. */
export function unfold(root: HTMLElement, words: string | undefined): void {
  const looked = words?.trim().toLowerCase();
  if (!looked) return;
  // A fold may lie in another one.
  for (let within: Element | undefined = root; within;) {
    const fold: Element | undefined = [...within.querySelectorAll('details:not([open])')].find(
      (box) => box.textContent.toLowerCase().includes(looked),
    );
    if (fold instanceof HTMLDetailsElement) fold.open = true;
    within = fold;
  }
}

/** A picture that is drawn at last: what stands on it by its shares may be shown (`.keyed`). */
export function watchPictures(root: HTMLElement): void {
  root.addEventListener(
    'load',
    (event) => {
      if (!(event.target instanceof HTMLImageElement)) return;
      event.target.removeAttribute('data-live-wait');
      event.target.parentElement?.toggleAttribute('data-live-drawn', true);
      const page = event.target.closest<HTMLElement>('.scroll');
      if (page) more(page);
    },
    true,
  );
}

/** A page that goes on below its edge fades there; one that ends does not. */
export function markMore(root: ParentNode): void {
  for (const box of root.querySelectorAll<HTMLElement>('.scroll')) more(box);
}
const more = (box: HTMLElement): void => {
  box.toggleAttribute('data-live-more', box.scrollHeight - box.scrollTop - box.clientHeight > 8);
};
export function watchScroll(root: HTMLElement): void {
  root.addEventListener(
    'scroll',
    (event) => {
      if (event.target instanceof HTMLElement && event.target.classList.contains('scroll'))
        more(event.target);
    },
    true,
  );
}

/** A field is as tall as its words; one on a page that is not open has no height to measure. */
export function growNote(field: HTMLTextAreaElement): void {
  if (!field.offsetParent) return;
  field.style.height = 'auto';
  field.style.height = `${String(field.scrollHeight)}px`;
}
