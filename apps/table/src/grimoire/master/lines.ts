import type { Desk } from './desk.ts';
import { openItem } from './story.ts';

/**
 * The line a page stands at. What is opened begins at its top, whatever was read before it on the same
 * page: another step, another face, another scene. What the master comes back to lies at the line it was
 * left at: a page leafed back to, a bookmark, the step under a seal's card.
 */
export interface Lines {
  /** Before the pages are drawn: how far each was read. */
  readonly keep: () => void;
  /** After they were drawn; `back` when the master comes back to them. */
  readonly settle: (back: boolean) => void;
}
type Side = 'l' | 'r';

/** What lies on a page, in one word. */
function lies({ ui }: Desk, side: Side, page: HTMLElement, open: number): string {
  const card = page.firstElementChild;
  const chosen = ui.tool === 'fight' ? ui.draft?.from : ui.tool === 'give' ? ui.gift : null;
  return [
    side,
    page.dataset['k'],
    ui.tab === 'story' && !ui.fight && !ui.pen
      ? `${String(ui.index)}.${ui.tool ?? String(open)}.${chosen ?? ''}`
      : '',
    card instanceof HTMLElement ? card.dataset['k'] : '',
  ].join('|');
}

export function bindLines(book: HTMLElement, desk: Desk): Lines {
  const read = new Map<string, number>();
  const now = new Map<Side, { readonly what: string; readonly page: HTMLElement }>();
  const pageAt = (side: Side) => {
    const page = book.querySelector<HTMLElement>(`.leaf.${side} > .body`);
    // Where the book is held one page at a time the other has no line of its own.
    return page?.clientHeight ? page : null;
  };
  return {
    keep: () => {
      for (const side of ['l', 'r'] as const) {
        const lay = now.get(side);
        if (lay && pageAt(side) === lay.page) read.set(lay.what, lay.page.scrollTop);
      }
    },
    settle: (back) => {
      for (const side of ['l', 'r'] as const) {
        const page = pageAt(side);
        const was = now.get(side);
        if (!page) {
          now.delete(side);
          continue;
        }
        const what = lies(desk, side, page, openItem(desk));
        if (was?.what === what && was.page === page) continue;
        now.set(side, { what, page });
        page.scrollTop = back || was?.what === what ? (read.get(what) ?? 0) : 0;
      }
    },
  };
}
