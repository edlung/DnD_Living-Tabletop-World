import type { Campaign } from '../data.ts';
import { store } from '../html.ts';
import { evening } from '../words.ts';
import { evenings, journalOf, write, type JournalLine } from './journal.ts';

/**
 * The path through the evenings (offline Stage 1420, ADR 0086, after ADR 0074 §1.5): every chapter
 * of the book with a hint where the table is — the ribbon's chapter (or the one opened last), the
 * chapters the DM marked played, the next by the book (the first unplayed after where the table
 * is), the rest later. A hint is never a lock: every chapter opens. Beside it, how many of the
 * chapter's clues the table found and the days the log saw its scenes. A clue's data says where it
 * lies, not where it leads, so the path does not guess which chapter a clue opens (ADR 0074 §1.6).
 * The marks — played chapters, found clues — are the DM's, kept on the device with the book.
 */
export type PathStatus = 'here' | 'played' | 'next' | 'later';

export interface PathRow {
  readonly chapter: number;
  readonly status: PathStatus;
  /** Whether the DM marked it played (a chapter can be both here and played). */
  readonly played: boolean;
  /** The chapter's clues the table found, of how many. */
  readonly clues: { readonly found: number; readonly of: number };
  /** The days the log saw this chapter's scenes, oldest first. */
  readonly days: readonly number[];
}

export interface PathMarks {
  readonly played: readonly number[];
  readonly found: readonly string[];
}

const playedKey = (campaign: Campaign): string => `played:${campaign.id}`;
const foundKey = (campaign: Campaign): string => `found:${campaign.id}`;

export const marksOf = (campaign: Campaign): PathMarks => ({
  played: store.get<number[]>(playedKey(campaign), []),
  found: store.get<string[]>(foundKey(campaign), []),
});

/** «Вечер сыгран» pressed: the mark on or off, and the log says so. */
export function togglePlayed(campaign: Campaign, chapter: number): boolean {
  const list = marksOf(campaign).played;
  const on = !list.includes(chapter);
  store.set(
    playedKey(campaign),
    on ? [...list, chapter].sort((a, b) => a - b) : list.filter((n) => n !== chapter),
  );
  if (on) write(campaign, 'note', `${evening(chapter)} сыгран`);
  return on;
}

/** «Стол нашёл» pressed on a clue: the mark on or off, and the log says so. */
export function toggleFound(campaign: Campaign, clue: string): boolean {
  const list = marksOf(campaign).found;
  const on = !list.includes(clue);
  store.set(foundKey(campaign), on ? [...list, clue] : list.filter((k) => k !== clue));
  const name = campaign.clues.find((c) => c.key === clue)?.name;
  if (name)
    write(campaign, 'note', on ? `Стол нашёл улику: ${name}` : `Отметка снята: улика «${name}»`, {
      bright: `${on ? '' : '-'}clue:${name}`,
    });
  return on;
}

/** The chapter the last scene line of the log opened, or null. */
export function lastOpened(lines: readonly JournalLine[]): number | null {
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (line?.kind === 'scene' && line.chapter !== undefined) return line.chapter;
  }
  return null;
}

const dayOf = (at: number): number => {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** The path's rows in the book's order. `here` is the ribbon's chapter, else the one opened last. */
export function pathOf(
  campaign: Campaign,
  here: number | null,
  marks: PathMarks,
  lines: readonly JournalLine[],
): PathRow[] {
  const chapters = campaign.chapters;
  const played = new Set(marks.played);
  const at = here === null ? -1 : chapters.findIndex((c) => c.number === here);
  const next = chapters.findIndex((c, i) => i > at && !played.has(c.number) && c.number !== here);
  // Days a chapter's scenes were opened in the log, an evening counted once.
  const days = new Map<number, Set<number>>();
  for (const night of evenings(lines)) {
    for (const line of night) {
      if (line.kind !== 'scene' || line.chapter === undefined) continue;
      const seen = days.get(line.chapter) ?? new Set<number>();
      seen.add(dayOf(night[0]?.at ?? line.at));
      days.set(line.chapter, seen);
    }
  }
  const found = new Set(marks.found);
  return chapters.map((chapter, i) => {
    const isPlayed = played.has(chapter.number);
    const status: PathStatus =
      chapter.number === here ? 'here' : isPlayed ? 'played' : i === next ? 'next' : 'later';
    return {
      chapter: chapter.number,
      status,
      played: isPlayed,
      clues: {
        found: chapter.clues.filter((key) => found.has(key)).length,
        of: chapter.clues.length,
      },
      days: [...(days.get(chapter.number) ?? [])].sort((a, b) => a - b),
    };
  });
}

/** The path as the book holds it now: the ribbon's chapter, the marks, the log. */
export const pathNow = (campaign: Campaign, ribbonChapter: number | null): PathRow[] => {
  const lines = journalOf(campaign);
  return pathOf(campaign, ribbonChapter ?? lastOpened(lines), marksOf(campaign), lines);
};

export function routeChoices(campaign: Campaign, n: number) {
  const chapters = campaign.chapters;
  const i = chapters.findIndex((x) => x.number === n);
  if (i < 0) return [];
  const key = chapters[i]?.freeOrder ?? chapters[i + 1]?.freeOrder;
  return key ? chapters.filter((c) => c.freeOrder === key) : [];
}
