/** Run inside the browser. The art is decorative, the control itself must also have a name. */
export function playerControlIssues(): string[] {
  const root = document.querySelector('dialog:modal') ?? document;
  const visible = (element: Element) => {
    if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const box = element.getBoundingClientRect();
    return box.width >= 8 && box.height >= 8;
  };
  const problems: string[] = [];
  for (const el of root.querySelectorAll<HTMLElement>('button, summary, [role="button"]')) {
    if (!visible(el) || el.closest('[inert]')) continue;
    const closed = el.closest('details:not([open])');
    if (closed && !closed.querySelector(':scope > summary')?.contains(el)) continue;
    const name = el.getAttribute('aria-label') ?? el.innerText.trim();
    if (!name) problems.push('Unnamed ' + (el.id || el.className));
    // A square's own graphic is its token or the reticle at the chosen destination.
    if (el.matches('.board-square') && !el.matches(':focus-visible, .is-selected, .is-pointed'))
      continue;
    const icon = [
      ...el.querySelectorAll(
        '.glyph, img, svg, .die-shape, .map-pin-dot, .square-aim, .dice-step-mark',
      ),
    ].some(
      (image) =>
        visible(image) &&
        (!(image instanceof HTMLImageElement) || image.naturalWidth > 0) &&
        (!image.matches('.glyph, .square-aim') || getComputedStyle(image).maskImage !== 'none') &&
        (!image.matches('.dice-step-mark') ||
          getComputedStyle(image, '::before').content !== 'none'),
    );
    const symbol =
      el.matches('.cheer-button, .builder-move, .dice-pick-less') && !!el.textContent.trim();
    const disclosure =
      el.matches('summary') &&
      getComputedStyle(el).display === 'list-item' &&
      getComputedStyle(el).listStyleType !== 'none';
    const mask = getComputedStyle(el, '::before');
    if (!icon && !symbol && !disclosure && !(mask.content !== 'none' && mask.maskImage !== 'none'))
      problems.push('Missing icon: ' + (name || el.className));
  }
  return problems;
}
