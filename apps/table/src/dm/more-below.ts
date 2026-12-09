/**
 * «There is more below» (playtest 2026-12-09, finding 22): a page that scrolls ended at the folio
 * with no sign of it — the title page's steps and its last buttons lay under the fold, and the
 * folio's «Заметка» looked as if it lay over the cut line. While a page has more below, the page
 * carries `data-more` and the paper fades into the folio (`styles/more-below.css`).
 */
const NEAR = 6;

export function watchMore(dm: HTMLElement): () => void {
  const bodies = [...dm.querySelectorAll<HTMLElement>('.page > .page-body')];
  const mark = () => {
    for (const body of bodies)
      body.parentElement?.toggleAttribute(
        'data-more',
        body.scrollHeight - body.scrollTop - body.clientHeight > NEAR,
      );
  };
  let waiting = 0;
  const soon = () => {
    if (waiting) return;
    waiting = requestAnimationFrame(() => {
      waiting = 0;
      mark();
    });
  };
  // A page turned or a note opened changes what the page holds; the window, how much of it shows.
  const grown = new MutationObserver(soon);
  const sized = new ResizeObserver(soon);
  for (const body of bodies) {
    body.addEventListener('scroll', soon, { passive: true });
    grown.observe(body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'hidden'],
    });
    sized.observe(body);
  }
  soon();
  return () => {
    cancelAnimationFrame(waiting);
    grown.disconnect();
    sized.disconnect();
    for (const body of bodies) body.removeEventListener('scroll', soon);
  };
}
