import { flushSync } from 'react-dom';

type Direction = 'forward' | 'back';
const faces = 'data-turn-face';
const pairs = [
  ['.dmb-left', '.dmb-right'],
  ['.dmb-path-front', '.dmb-path-list'],
  ['.folio-portrait-page', '.folio-index'],
  ['.dice-panel-main', '.dice-panel-log'],
  ['.edition-contents', '.edition-manuscript'],
  ['.hero-card', '.hero-main'],
  ['.builder-nav', '.builder-body'],
  ['.book-page--left', '.book-page--right'],
] as const;

function surface(): HTMLElement | null {
  const modal = [...document.querySelectorAll<HTMLDialogElement>('dialog:modal')].at(-1);
  if (modal)
    return modal.closest(".session-shell[data-campaign-theme='lighthouse']") &&
      modal.matches('.hero-dialog,.builder-dialog,.chronicle-dialog,.guide-dialog,.entity-folio')
      ? modal
      : null;
  const book = document.querySelector<HTMLElement>(
    ".session-shell[data-campaign-theme='lighthouse'] [data-volume='book']",
  );
  return book?.querySelector<HTMLElement>('.sheet:not([hidden])') ?? null;
}

function visible(root: HTMLElement, selector: string) {
  return [...root.querySelectorAll<HTMLElement>(selector)].find(
    (element) => element.getClientRects().length > 0 && !element.closest('[hidden],[inert]'),
  );
}

function spreadOf(root: HTMLElement) {
  if (window.innerWidth <= 900) return null;
  for (const [a, b] of pairs) {
    const left = visible(root, a);
    const right = visible(root, b);
    if (!left || !right) continue;
    const l = left.getBoundingClientRect();
    const r = right.getBoundingClientRect();
    if (l.width && r.width && l.right <= r.left + 3) return { left, right };
  }
  return null;
}

function paperOf(root: HTMLElement) {
  return (
    visible(
      root,
      '.reading-leaves,.dmb-spread,.dmb-path,.edition-spread,.sheet-body > .dice-panel',
    ) ?? root
  );
}

let active: { readonly pending: boolean; commit: () => void; skip: () => void } | null = null;
let inside = false;

/** A reader can choose the visible page again while a different leaf is still being captured. */
export function needsPageTurn<T extends string | number>(shown: T, chosen: T) {
  return shown !== chosen || active?.pending === true;
}

/** Commit navigation once, even if another tab is chosen before the browser captures the first. */
export function turnFolio(change: () => void, direction: Direction = 'forward'): void {
  if (inside) {
    change();
    return;
  }
  if (active) {
    active.commit();
    active.skip();
  }
  const root = surface();
  if (!root || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change();
    return;
  }
  if (typeof document.startViewTransition !== 'function') {
    flushSync(change);
    const incoming = surface();
    if (!incoming) return;
    paperOf(incoming).animate(
      [
        {
          transform: 'rotateY(' + (direction === 'back' ? '-7deg' : '7deg') + ')',
        },
        { transform: 'none' },
      ],
      { duration: 240, easing: 'ease-out' },
    );
    return;
  }
  // Capture only the outgoing paper. The incoming spread and the toolbar
  // stay live underneath, including on Retina displays in WebKit.
  const spread = spreadOf(root);
  const printed = spread
    ? [
        { element: spread.left, name: 'verso' },
        { element: spread.right, name: 'recto' },
      ]
    : [{ element: paperOf(root), name: 'leaf' }];
  let landing: HTMLElement | undefined;
  let unfold: Animation | undefined;
  const clearFaces = () => {
    for (const { element } of printed) element.removeAttribute(faces);
  };
  let committed = false;
  let cancelled = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    inside = true;
    try {
      flushSync(change);
    } finally {
      inside = false;
    }
  };
  document.documentElement.dataset['folioTurn'] = direction;
  for (const { element, name } of printed) element.setAttribute(faces, name);
  const transition = document.startViewTransition(() => {
    commit();
    if (cancelled) return;
    clearFaces();
    const next = surface();
    if (!next) {
      transition.skipTransition();
      return;
    }
    const incoming = spread && spreadOf(next);
    if (incoming) {
      landing = direction === 'forward' ? incoming.left : incoming.right;
      landing.dataset['turnLanding'] = direction;
      unfold = landing
        .getAnimations()
        .find((a) => a instanceof CSSAnimation && a.animationName === 'folio-land');
      unfold?.pause();
    }
  });
  const cleanup = () => {
    if (active !== current) return;
    active = null;
    clearFaces();
    landing?.removeAttribute('data-turn-landing');
    delete document.documentElement.dataset['folioTurn'];
  };
  const current = {
    get pending() {
      return !committed;
    },
    commit,
    skip: () => {
      cancelled = true;
      transition.skipTransition();
      cleanup();
    },
  };
  active = current;
  void transition.ready.then(
    () => {
      if (active !== current || !unfold) return;
      // The live back of the leaf must meet the edge of the outgoing snapshot
      // even when the browser takes several frames to capture the old spread.
      const hinge = document
        .getAnimations()
        .find((a) => a instanceof CSSAnimation && a.animationName === 'folio-fold-out');
      unfold.play();
      if (hinge && hinge.startTime !== null) unfold.startTime = hinge.startTime;
    },
    () => {},
  );
  void transition.finished.then(cleanup, cleanup);
}
