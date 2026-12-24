/**
 * The book is drawn from anew on the pages that lay there a moment ago: what has not changed on them stays
 * as it is, its pictures, its small table and what the reader had opened.
 */
const SETTLED_MS = 3_000;

export function layBefore(book: HTMLElement, before: HTMLElement | null): void {
  if (!before) return;
  for (const gone of before.querySelectorAll('.turning, .ribbon.is-over')) gone.remove();
  book.append(...before.childNodes);
  // Laid here again, not come: what rose or was put down on these pages does not do it twice.
  book.classList.add('is-laid');
  window.setTimeout(() => {
    book.classList.remove('is-laid');
  }, SETTLED_MS);
}
