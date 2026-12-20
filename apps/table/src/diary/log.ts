/**
 * The evening's diary (offline Stage 1660, ADR 0106): what happened on this device, kept on it for
 * a later look — which page opened and how long it took, what was pressed, what failed. Nothing
 * leaves the device: the DM saves the diary to a file and sends it to whoever looks at it. What
 * was typed is never written down, only the words on what was pressed.
 *
 * This module is the diary's arithmetic, without the page: `diary.ts` listens and keeps.
 */
export type DiaryKind =
  /** A page of the table opened: its screen and book, and the milliseconds it took. */
  | 'open'
  /** A button or a link pressed: its own words. */
  | 'press'
  /** A script failed: the message and where. */
  | 'error'
  /** A picture or a file the page asked for did not come. */
  | 'missing'
  /** The book's link to the players' phones dropped or came back. */
  | 'link'
  /** A newer version of the table took the place of the open page. */
  | 'updated'
  /** A word the DM wrote for the look afterwards. */
  | 'note'
  /** The device's check (offline Stage 1670). */
  | 'check';

export interface DiaryEntry {
  /** When, in ms since 1970. */
  readonly t: number;
  /** The screen it happened on: `dm`, `tv`, `player`, `print`, `start`, `check`. */
  readonly s: string;
  readonly k: DiaryKind;
  /** What, in a line. */
  readonly w: string;
}

/** The newest entries a device keeps: about 250 KB at the longest lines. */
export const DIARY_MAX = 2000;
/** The longest line an entry keeps. */
export const LINE_MAX = 160;

/** A line cut to its length on one line: no line breaks, no runs of spaces. */
export function line(text: string, max = LINE_MAX): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

/** The list with one entry more, the oldest dropped beyond `max`. */
export function appended(
  list: readonly DiaryEntry[],
  entry: DiaryEntry,
  max = DIARY_MAX,
): DiaryEntry[] {
  const next = [...list, { ...entry, w: line(entry.w) }];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** Entries read back from storage: only the ones of the right shape. */
export function readEntries(text: string | null): DiaryEntry[] {
  if (!text) return [];
  try {
    const list = JSON.parse(text) as unknown;
    if (!Array.isArray(list)) return [];
    return list.filter(
      (e): e is DiaryEntry =>
        typeof e === 'object' &&
        e !== null &&
        typeof (e as DiaryEntry).t === 'number' &&
        typeof (e as DiaryEntry).s === 'string' &&
        typeof (e as DiaryEntry).k === 'string' &&
        typeof (e as DiaryEntry).w === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * The words of a pressed control: its own name for people (`aria-label`, then its text), with
 * the control's kind in the page's terms (`data-p`, `data-act`) when it has one. A hero's code in
 * a link is never written: it is the whole sheet.
 */
export function pressWords(parts: {
  readonly label?: string | null;
  readonly text?: string | null;
  readonly kind?: string | null;
  readonly href?: string | null;
}): string {
  const said = line(parts.label || parts.text || '', 60);
  const href = parts.href?.startsWith('#hero-') ? '#hero-…' : (parts.href ?? '');
  const where = href.startsWith('#') ? ` → ${line(href, 60)}` : '';
  const kind = parts.kind ? ` [${parts.kind}]` : '';
  return `${said || '(без слов)'}${kind}${where}`;
}

/** The page's address in the diary's words: the screen and the book, never a hero's code. */
export function placeWords(hash: string): string {
  if (hash.startsWith('#hero-')) return 'карточка по коду героя';
  const cut = hash.split('~')[0] ?? '';
  return line(cut || '#start', 80);
}

export interface DiarySummary {
  readonly count: number;
  readonly errors: number;
  readonly since: number | null;
}

export function summary(list: readonly DiaryEntry[]): DiarySummary {
  return {
    count: list.length,
    errors: list.filter((e) => e.k === 'error' || e.k === 'missing').length,
    since: list[0]?.t ?? null,
  };
}

export const DIARY_KIND = 'ltw-table-diary';

export interface DiaryFile {
  readonly kind: typeof DIARY_KIND;
  readonly version: 1;
  readonly saved: string;
  /** What the device is: the browser's own words, the screen, the language, the table's build. */
  readonly device: Readonly<Record<string, string | number>>;
  readonly entries: readonly DiaryEntry[];
}

export function diaryFile(
  entries: readonly DiaryEntry[],
  device: Readonly<Record<string, string | number>>,
  now = new Date(),
): DiaryFile {
  return { kind: DIARY_KIND, version: 1, saved: now.toISOString(), device, entries };
}

/** «дневник-2026-12-03-dm.json»: the day and the screen the device was on last. */
export function diaryFileName(now: Date, screen: string): string {
  return `дневник-${now.toISOString().slice(0, 10)}-${screen || 'start'}.json`;
}
