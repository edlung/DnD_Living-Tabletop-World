/**
 * Draws a part of a path anew in its place (ADR 0114): what the reader folded or unfolded stays so
 * until its step changes (a joint move just earned unfolds by itself), and
 * the keyboard's focus goes back to the button it was on, or to the place itself when the button
 * went with the step it took.
 */
export function redraw(place: HTMLElement, html: string): void {
  const open = new Map<string, { readonly open: boolean; readonly stage: string | undefined }>();
  const folds = () => place.querySelectorAll<HTMLDetailsElement>('details[data-fold]');
  for (const fold of folds()) {
    const { fold: key = '', stage } = fold.dataset;
    open.set(key, { open: fold.open, stage });
  }
  const held = document.activeElement;
  const had = held instanceof HTMLElement && place.contains(held) ? pressOf(held) : null;
  place.innerHTML = html;
  for (const fold of folds()) {
    const was = open.get(fold.dataset['fold'] ?? '');
    if (was) fold.open = was.open || (was.stage !== fold.dataset['stage'] && fold.open);
  }
  if (had) focusIn(place, had);
}

/** What a button of a path does, and for whom. */
export interface Press {
  readonly g: string | undefined;
  readonly hero: string | undefined;
  readonly path: string | undefined;
  readonly pair: string | undefined;
}

export const pressOf = (button: HTMLElement): Press => {
  const { g, hero, path, pair } = button.dataset;
  return { g, hero, path, pair };
};

/** The button of the same press, else the next thing to do here, else the place. */
export function focusIn(place: HTMLElement, { g, hero, path, pair }: Press): void {
  const near = pair ? place.querySelector<HTMLElement>(`[data-fold="${pair}"]`) : null;
  const all = [...(near ?? place).querySelectorAll<HTMLElement>('[data-g]')];
  const same = all.find(
    (b) => b.dataset['g'] === g && b.dataset['hero'] === hero && b.dataset['path'] === path,
  );
  const next =
    same ??
    all.find((b) => b.classList.contains('is-primary')) ??
    near?.querySelector<HTMLElement>('summary');
  if (next) {
    next.focus({ preventScroll: true });
    return;
  }
  place.tabIndex = -1;
  place.focus({ preventScroll: true });
}
