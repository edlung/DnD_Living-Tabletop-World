import { mountTable, type TableHandle } from '../tv/table.ts';

/**
 * The table seen on a page of the book. There is one for as long as the book is open: it goes from
 * page to page with its light on, waits unseen where a page has no place for it, and is handed on
 * when the book is drawn from anew (another number of players, another level), so it never begins
 * from the dark again.
 */
interface Small {
  readonly campaign: string;
  readonly host: HTMLElement;
  readonly table: TableHandle;
}
let handed: { readonly small: Small; readonly timer: number } | null = null;
/** So long a small table waits for the book that is drawn from anew. */
const WAITS_MS = 2_000;

function taken(campaign: string): Small | null {
  if (!handed) return null;
  window.clearTimeout(handed.timer);
  const { small } = handed;
  handed = null;
  if (small.campaign === campaign) return small;
  small.table.destroy();
  return null;
}

function made(campaign: string, place: HTMLElement): Small {
  const host = document.createElement('div');
  host.className = 'mirror-host';
  place.replaceChildren(host);
  return { campaign, host, table: mountTable(host, campaign, { embedded: true }) };
}

export function bindMirror(
  book: HTMLElement,
  campaign: string,
  /** The flat picture of what lies on the table now: the place is never bare. */
  under: () => string | null,
): { readonly place: () => void; readonly stop: () => void } {
  let small = taken(campaign);
  small?.table.refresh();
  return {
    place: () => {
      const place = book.querySelector<HTMLElement>('.leaf .mirror');
      if (!place) return;
      const picture = under();
      place.style.backgroundImage = picture ? `url("${picture}")` : '';
      small ??= made(campaign, place);
      if (small.host.parentElement !== place) place.replaceChildren(small.host);
    },
    stop: () => {
      if (!small) return;
      const last = small;
      small = null;
      handed = {
        small: last,
        timer: window.setTimeout(() => {
          handed = null;
          last.table.destroy();
        }, WAITS_MS),
      };
    },
  };
}
