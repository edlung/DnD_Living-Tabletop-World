import { useEffect, useRef, useState } from 'react';

import { reportPart } from '../report/reporter.ts';
import { turnFolio } from '../book/volume-turn.tsx';

/**
 * The dock's sheets (docs/STAGE_320_DESIGN.md §5.1); DM sheets only in the DM perspective (the
 * DM's Images, docs/STAGE_330_DESIGN.md "DM controls"), and Players only with production sign-in
 * (docs/adr/0036-production-sign-in.md §4).
 */
export type SheetId =
  | 'player-book'
  | 'book'
  | 'places'
  | 'journal'
  | 'dice'
  | 'add'
  | 'encounter'
  | 'time'
  | 'history'
  | 'images'
  | 'players'
  | 'screen'
  | 'party'
  | 'notes'
  | 'session'
  | 'chat'
  | 'shared'
  | 'rules';

const SHEETS: readonly SheetId[] = [
  'player-book',
  'book',
  'places',
  'journal',
  'dice',
  'add',
  'encounter',
  'time',
  'history',
  'images',
  'players',
  'screen',
  'party',
  'notes',
  'session',
  'chat',
  'shared',
  'rules',
];

/**
 * The open sheet, remembered for this tab (docs/adr/0043-dm-screen.md §4): a reload, or an iPad
 * that slept and reloaded the page, comes back to it. Only a sheet's name; never world data. A
 * browser that refuses storage simply forgets.
 */
const storedKey = (key: string) => `ltw.sheet:${key}`;
const bookReturnKey = (key: string) => storedKey(key) + ':from-book';

/** Selecting the DM's volume on the shelf opens its ribbon, even after visiting another tool. */
export function enterMasterBook(campaignId: string): void {
  const seat = `${campaignId}:DM`;
  rememberSheet(seat, 'book', 'book');
  try {
    sessionStorage.removeItem(bookReturnKey(seat));
  } catch {
    // Without storage the book is already this seat's default.
  }
}

function rememberedSheet(key: string | undefined, first: SheetId | null): SheetId | null {
  if (key === undefined) return first;
  try {
    const value = sessionStorage.getItem(storedKey(key));
    if (value === 'chat' || value === 'shared') return first;
    return value === null ? first : (SHEETS.find((id) => id === value) ?? null);
  } catch {
    return first;
  }
}

function rememberSheet(
  key: string | undefined,
  sheet: SheetId | null,
  first: SheetId | null,
): void {
  if (key === undefined) return;
  try {
    if (sheet === null && !first) sessionStorage.removeItem(storedKey(key));
    else sessionStorage.setItem(storedKey(key), sheet ?? 'scene');
  } catch {
    // Storage refused (a private window): the sheet is simply not remembered.
  }
}

/** The character dialog's tabs (Stage 500); Story is a hero's own player's and the DM's (ADR 0073 §5). */
export type HeroTab = 'overview' | 'skills' | 'spells' | 'inventory' | 'story';

export const sheetElementId = (id: SheetId) => `sheet-${id}`;
export const dockButtonId = (id: SheetId | 'scene' | 'chronicle' | 'character') => `dock-${id}`;
/** The dock's More (ADR 0043 §3): where focus goes back for an item that waits under it. */
export const DOCK_MORE_ID = 'dock-more';

/** Moves focus to an element still on screen, if there is one. */
export function focusOn(element: HTMLElement | null | undefined): boolean {
  if (!element?.isConnected || !element.getClientRects().length) return false;
  element.focus({ preventScroll: true });
  return true;
}

/**
 * What the shell shows around the stage: at most one open sheet, the Chronicle book, and which
 * of a sheet or the selection opened last, so Escape closes the topmost and returns focus to
 * where it came from (design §7). Visual state only, never in world state; the open sheet is
 * remembered for the tab under `rememberAs` (the perspective), so a reload comes back to it.
 */
export function useShell(rememberAs?: string, first: SheetId | null = null) {
  const [sheet, setOpenSheet] = useState<SheetId | null>(() => rememberedSheet(rememberAs, first));
  const setSheet = (next: SheetId | null) => {
    setOpenSheet(next);
    rememberSheet(rememberAs, next, first);
  };
  const [chronicle, setChronicle] = useState(false);
  // The Chronicle shows the campaign's whole book instead of its chapters (ADR 0072 §1).
  const [whole, setWhole] = useState(false);
  // The chapter the book was asked to open at (a recap's "Read on"); the book takes it once.
  const [chapter, setChapter] = useState<{ readonly chronicleId: string } | null>(null);
  // The character dialog (Stage 500): whose sheet is open, and the tab it was last read at.
  const [hero, setHero] = useState<string | null>(null);
  const [heroTab, setHeroTab] = useState<HeroTab>('overview');
  const last = useRef<'sheet' | 'details'>('sheet');
  // A section opened from the DM's book (ADR 0074 §3.7): closing it comes back to the book.
  const [initialBook] = useState(() => {
    if ((first !== 'player-book' && first !== 'book') || !rememberAs || !sheet || sheet === first)
      return null;
    try {
      return sessionStorage.getItem(bookReturnKey(rememberAs)) === sheet ? first : null;
    } catch {
      return null;
    }
  });
  const fromBook = useRef<'book' | 'player-book' | null>(initialBook);
  const rememberOrigin = (book: typeof fromBook.current, next: SheetId | null) => {
    fromBook.current = book;
    if ((first !== 'player-book' && first !== 'book') || !rememberAs) return;
    try {
      if (book === first && next) sessionStorage.setItem(bookReturnKey(rememberAs), next);
      else sessionStorage.removeItem(bookReturnKey(rememberAs));
    } catch {
      /* Session storage is optional. */
    }
  };
  // Save the reader's destination on the gesture. A reload can precede the browser's first animation frame.
  const turnTo = (
    next: SheetId | null,
    book: typeof fromBook.current,
    direction: 'forward' | 'back',
    onOpen?: () => void,
  ) => {
    rememberOrigin(book, next);
    rememberSheet(rememberAs, next, first);
    turnFolio(() => {
      setOpenSheet(next);
      last.current = 'sheet';
      onOpen?.();
    }, direction);
  };
  // What is open, for a report of what broke (docs/adr/0073-table-ideas.md §1): a name only.
  reportPart(chronicle ? 'chronicle' : hero !== null ? 'hero' : (sheet ?? 'none'));
  return {
    sheet,
    playerEdition: first === 'player-book',
    masterEdition: first === 'book',
    returnsToPlayerBook: fromBook.current === 'player-book',
    chronicle,
    chronicleChapter: chapter,
    chronicleWhole: whole,
    showWholeBook: setWhole,
    hero,
    heroTab,
    /** Opens a character's dialog, at a tab when one is named (else where it was last read). */
    openHero: (entityId: string, tab?: HeroTab) => {
      turnFolio(() => {
        setHero(entityId);
        if (tab) setHeroTab(tab);
      });
    },
    closeHero: () => {
      turnFolio(() => {
        setHero(null);
      }, 'back');
    },
    showHeroTab: setHeroTab,
    /** The dock: opens a sheet, or closes it when it is already open. */
    toggleSheet: (id: SheetId) => {
      const closing = sheet === id;
      const book = !closing && (sheet === 'book' || sheet === 'player-book') ? sheet : null;
      turnTo(closing ? null : id, book, closing || id === first ? 'back' : 'forward');
    },
    openSheet: (id: SheetId) => {
      turnTo(id, null, id === first ? 'back' : 'forward');
    },
    openSheetFromBook: (id: SheetId) => {
      turnTo(id, first === 'player-book' ? 'player-book' : 'book', 'forward');
    },
    closeSheet: () => {
      if (sheet === null) return;
      const origin = fromBook.current;
      const next = origin !== sheet ? origin : null;
      turnTo(next, null, 'back', () => {
        requestAnimationFrame(() => {
          if (
            next &&
            focusOn(
              document.querySelector<HTMLElement>(
                `#${sheetElementId(next)} [data-book-sheet="${sheet}"]`,
              ),
            )
          )
            return;
          if (!focusOn(document.getElementById(dockButtonId(sheet))))
            focusOn(document.getElementById(DOCK_MORE_ID));
        });
      });
    },
    /** Closes the open sheet without moving focus (what was picked in it took focus). */
    dismissSheet: () => {
      rememberOrigin(null, null);
      setSheet(null);
    },
    /** Opens the book, at a chapter when one is named (each asking is a new one). */
    openChronicle: (chronicleId: string | null = null) => {
      turnFolio(() => {
        if (chronicleId !== null) {
          setChapter({ chronicleId });
          setWhole(false);
        }
        setChronicle(true);
      });
    },
    /** Opens the Chronicle at the campaign's whole book. */
    openBook: () => {
      turnFolio(() => {
        setWhole(true);
        setChronicle(true);
      });
    },
    closeChronicle: () => {
      turnFolio(() => {
        setChronicle(false);
      }, 'back');
    },
    /** The selection's panel opened: it is now the topmost for Escape. */
    detailsOpened: () => {
      last.current = 'details';
    },
    /** Which of a sheet or the details panel opened last. */
    topmost: () => last.current,
  };
}

export type Shell = ReturnType<typeof useShell>;

/** Text-entry inputs: Escape in one that holds a draft never closes what holds it. */
const TEXT_INPUTS: ReadonlySet<string> = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'number',
  'password',
]);

/**
 * Whether Escape was pressed inside a text field that holds something: a draft is never closed
 * away by the key that, in a field, people press to undo a suggestion or leave a menu.
 */
export function isDraftField(target: EventTarget | null): boolean {
  if (target instanceof HTMLTextAreaElement) return target.value.trim() !== '';
  if (target instanceof HTMLInputElement) {
    // A read-only field (a link shown to copy) holds no draft of the person's.
    return TEXT_INPUTS.has(target.type) && !target.readOnly && target.value.trim() !== '';
  }
  return target instanceof HTMLElement && target.isContentEditable
    ? target.textContent.trim() !== ''
    : false;
}

/**
 * Escape closes the topmost sheet or panel (design §7); `onEscape` says whether it closed one.
 * A modal dialog (the Chronicle) closes itself, a reaction question is never dismissed, and
 * Escape inside a text field that holds a draft closes nothing.
 */
export function useEscape(onEscape: () => boolean): void {
  const handler = useRef(onEscape);
  useEffect(() => {
    handler.current = onEscape;
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      if (event.target instanceof Element && event.target.closest('[role="alertdialog"]')) return;
      if (isDraftField(event.target)) return;
      if (handler.current()) event.preventDefault();
    };
    document.addEventListener('keydown', listener);
    return () => {
      document.removeEventListener('keydown', listener);
    };
  }, []);
}
