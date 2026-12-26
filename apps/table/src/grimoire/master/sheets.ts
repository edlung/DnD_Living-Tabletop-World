import {
  boxesOf,
  isSheet,
  sheetsOf,
  ticksOf,
  toggleTick,
  type Sheet,
} from '../../dm/master-sheet.ts';
import { h, raw, type Html } from '../../html.ts';
import { evening as eveningWord } from '../../words.ts';
import { word } from '../kit.ts';
import { pageSound } from '../sounds.ts';
import { cx } from '../view.ts';
import { chapterAt, type Desk } from './desk.ts';
import { sheetWords } from './sheet-words.ts';

/**
 * The book's sheets at hand on every page: «Лист мастера…», «Пир», «Камень». A strip of paper looks
 * out among the bookmarks; one press lays the sheet over the right page (over the whole page where
 * one fills the screen), one more puts it away. Nothing under it is closed or turned meanwhile, so
 * the master comes back to the very line. It lies in the book alone: no word of it goes to the table
 * or to a phone.
 */
const sheetsAt = (desk: Desk): readonly Sheet[] => sheetsOf(desk.campaign, chapterAt(desk));
const openOf = (desk: Desk): Sheet | undefined =>
  desk.ui.sheet === null ? undefined : sheetsAt(desk).find((x) => x.n === desk.ui.sheet);

export const hasSheets = (desk: Desk): boolean => sheetsAt(desk).length > 0;

/** How the open book stands with its sheets, for the styles. */
export const sheetClasses = (desk: Desk): string =>
  cx(hasSheets(desk) && 'has-sheets', openOf(desk) && 'with-sheet');

/** The strip of paper among the bookmarks. */
export function sheetMark(desk: Desk): Html {
  const count = sheetsAt(desk).length;
  if (!count) return raw('');
  const open = openOf(desk) !== undefined;
  return h`<button type="button" class="${cx('sheet-mark', open && 'on')}" data-k="sheet-mark" data-act="g-sheet" aria-expanded="${String(open)}" title="${open ? 'Убрать лист' : 'Листы мастера: лягут поверх страницы'}"><span>${count > 1 ? 'Листы' : 'Лист'}</span></button>`;
}

/** The sheet itself, on the right page. */
export function looseSheet(desk: Desk): Html {
  const open = openOf(desk);
  if (!open) return raw('');
  const all = sheetsAt(desk);
  const evening = chapterAt(desk);
  const near = (x: Sheet) => x.chapter === evening || isSheet(x);
  const names = all.map((x) => {
    const name = word({ act: 'g-sheet-pick', data: { n: x.n } }, x.name, x.n === open.n);
    return near(x) ? name : h`<span class="far">${name}</span>`;
  });
  return h`<section class="loose" data-k="loose" aria-label="Лист книги">
    <p class="run"><span>Видите только вы</span><button type="button" data-act="g-sheet">Убрать лист</button></p>
    ${all.length > 1 ? h`<div class="loose-names" role="group" aria-label="Листы книги">${names}</div>` : ''}
    <div class="loose-text scroll" data-k="loose-${open.n}" tabindex="0" role="region" aria-label="${open.title}"><header>${near(open) ? '' : h`<p class="soft">${eveningWord(open.chapter)}</p>`}<h2>${open.title}</h2></header>${sheetWords(open.text, ticksOf(desk.campaign.id, open.title))}</div>
  </section>`;
}

/** Where each sheet was read, and which one lay open on an evening: for as long as this window lives. */
interface Read {
  readonly open: Record<string, number>;
  /** The line at the top of the sheet, and how much of it has gone over the edge. */
  readonly at: Record<string, readonly [line: number, part: number]>;
}
const KEY = (campaign: string): string => `grimoire:sheets:${campaign}`;
function readOf(campaign: string): Read {
  try {
    const kept = JSON.parse(
      sessionStorage.getItem(KEY(campaign)) ?? 'null',
    ) as Partial<Read> | null;
    return { open: { ...kept?.open }, at: { ...kept?.at } };
  } catch {
    return { open: {}, at: {} };
  }
}

/** What may go on beside an open sheet: the fight on the left page, a throw, a search. */
const BESIDE = /^(?:fight-|roll$|ask-roll$|search$|g-hint-off$)/;

/** The sheet that lay open when the book was drawn from anew by another device's word. */
let lying: { readonly campaign: string; readonly n: number } | null = null;

export function bindSheets(
  book: HTMLElement,
  desk: Desk,
  draw: () => void,
  /** The book is drawn from anew where it lay open. */
  again: boolean,
): {
  readonly press: (act: string, target: HTMLElement) => boolean;
  readonly away: () => boolean;
  readonly drawn: () => void;
  readonly stop: () => void;
} {
  const { campaign, ui } = desk;
  const read = readOf(campaign.id);
  if (again && lying?.campaign === campaign.id) ui.sheet = lying.n;
  const box = () => book.querySelector<HTMLElement>('.loose-text');
  const keep = () => {
    try {
      sessionStorage.setItem(KEY(campaign.id), JSON.stringify(read));
    } catch {
      // A browser without a store opens a sheet at its head.
    }
  };
  /** The page a sheet was drawn on last: another sheet or another width is brought to its line. */
  let set = '';
  const drawn = () => {
    const page = box();
    const now = page && ui.sheet !== null ? `${String(ui.sheet)}:${String(page.clientWidth)}` : '';
    lying = ui.sheet === null ? null : { campaign: campaign.id, n: ui.sheet };
    if (now === set) return;
    set = now;
    const [line, part] = read.at[String(ui.sheet)] ?? [0, 0];
    const at = page?.children[line];
    if (!page || !at) return;
    const from = at.getBoundingClientRect();
    page.scrollTop +=
      line || part ? from.top - page.getBoundingClientRect().top + part * from.height : 0;
  };
  const onScroll = (event: Event) => {
    const page = box();
    if (event.target !== page || !page || ui.sheet === null) return;
    const top = page.getBoundingClientRect().top;
    const lines = [...page.children].map((x) => x.getBoundingClientRect());
    const line = Math.max(
      0,
      lines.findIndex((x) => x.bottom > top),
    );
    const at = lines[line];
    read.at[String(ui.sheet)] =
      page.scrollTop > 0 && at?.height ? [line, (top - at.top) / at.height] : [0, 0];
  };
  book.addEventListener('scroll', onScroll, true);
  window.addEventListener('pagehide', keep);

  const lay = (n: number) => {
    ui.sheet = n;
    read.open[String(chapterAt(desk))] = n;
    draw();
    keep();
    // The keys that scroll a page scroll the sheet.
    box()?.focus({ preventScroll: true });
  };
  const away = (): boolean => {
    if (ui.sheet === null) return false;
    ui.sheet = null;
    draw();
    keep();
    return true;
  };
  return {
    drawn,
    away,
    press: (act, target) => {
      const open = openOf(desk);
      switch (act) {
        case 'g-sheet': {
          pageSound();
          if (away()) {
            book.querySelector<HTMLElement>('.sheet-mark')?.focus({ preventScroll: true });
            return true;
          }
          const all = sheetsAt(desk);
          const last = read.open[String(chapterAt(desk))];
          const first = all.find((x) => x.n === last) ?? all[0];
          if (first) lay(first.n);
          return true;
        }
        case 'g-sheet-pick':
          lay(Number(target.dataset['n'] ?? 0));
          return true;
        case 'g-sheet-tick': {
          const stands = open && boxesOf(open.text)[Number(target.dataset['n'] ?? -1)];
          if (!open || stands === undefined) return true;
          toggleTick(campaign.id, open.title, stands);
          draw();
          return true;
        }
        default:
      }
      if (!open || BESIDE.test(act) || target.dataset['tool'] === 'dice') return false;
      // Any other press asks for what lies under the sheet or for another page.
      away();
      return act === 'g-tab' && target.dataset['tab'] === ui.tab;
    },
    stop: () => {
      keep();
      book.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('pagehide', keep);
    },
  };
}
