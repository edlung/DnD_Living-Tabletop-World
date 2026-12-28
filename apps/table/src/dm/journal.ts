import { rehearsing } from './rehearsal.ts';
import type { Campaign } from '../data.ts';
import { store } from '../html.ts';

/**
 * The evening's log (offline Stage 1380, ADR 0082): what the book did at the table, written by
 * itself — the scenes opened, what went on the TV, the rolls thrown on the table, the fights begun
 * and ended, the notes written. Kept on the device with the book's state, at most `MAX` lines, the
 * oldest dropped first. The DM's secret rolls and the book's text are never written here.
 *
 * An evening is at the table; reading is not (offline Stage 1530, ADR 0093). An evening begins by
 * the master's word alone, never by a picture on the TV or a fight (2026-12-28), and goes on until
 * «Закончить вечер» or a pause of six hours. A scene opened or a note written while
 * no evening goes on is not logged: the DM is reading ahead. While one goes on the book tells of a
 * scene once the table is at it, not when it was leafed through (`grimoire/master/book.ts`). A roll
 * does not begin an evening (playtest 2026-12-09, finding 23): the first thing a player does with a
 * new card is try its dice, and that started the journal and the clock before «Вечер первый».
 */
export type JournalKind = 'scene' | 'tv' | 'roll' | 'fight' | 'note' | 'end';

export interface JournalLine {
  /** When, in milliseconds since 1970. */
  readonly at: number;
  readonly kind: JournalKind;
  readonly text: string;
  /** The spread a scene line opens (`leafKey`) and its chapter, for the pace. */
  readonly leaf?: string;
  readonly chapter?: number;
  /**
   * What of this line the table may hear again in «Итог вечера» (`told.ts`): a twenty on the die,
   * a hero back on their feet, a clue found, how it ended. In words for the table, with no number
   * of a roll and nothing the book says to the DM alone.
   */
  readonly bright?: string;
  /** Who sat at the table when the evening began, by the heroes' keys: on one of its first lines. */
  readonly party?: readonly string[];
}

export const MAX = 800;
export const EVENING_GAP_MS = 6 * 60 * 60 * 1000;
const SAME_WITHIN_MS = 2 * 60 * 1000;
type Named = Pick<Campaign, 'id'>;
const keyOf = (campaign: Named): string => `journal:${campaign.id}`;

/** The table's log; the shelf asks by the book's name alone. */
export const journalOf = (campaign: Named): JournalLine[] =>
  store.get<JournalLine[]>(keyOf(campaign), []);

/** Whether an evening goes on: its last line is not its end and is younger than the pause. */
export function eveningOn(lines: readonly JournalLine[], now: number = Date.now()): boolean {
  const last = lines[lines.length - 1];
  return last !== undefined && last.kind !== 'end' && now - last.at < EVENING_GAP_MS;
}

/** A line written now; the same line again within two minutes is not written twice. */
export function addLine(lines: readonly JournalLine[], line: JournalLine): JournalLine[] {
  const last = lines[lines.length - 1];
  if (
    last &&
    last.kind === line.kind &&
    last.text === line.text &&
    last.bright === line.bright &&
    line.at - last.at < SAME_WITHIN_MS
  )
    return [...lines];
  return [...lines, line].slice(-MAX);
}

interface Where {
  readonly leaf?: string;
  readonly chapter?: number;
  readonly bright?: string;
}

const beginnings = new Set<(campaign: Campaign) => void>();

/** Told when the DM begins an evening. */
export function onEveningBegin(listener: (campaign: Campaign) => void): () => void {
  beginnings.add(listener);
  return () => {
    beginnings.delete(listener);
  };
}

/**
 * Writes a line; true when it was written. While no evening goes on, only the line that begins one
 * is written (`begins`: «Начать вечер», with the scene it is begun at).
 */
export function write(
  campaign: Campaign,
  kind: JournalKind,
  text: string,
  extra: Where & { readonly begins?: boolean } = {},
  now: number = Date.now(),
): boolean {
  const clean = text
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, extra.bright?.match(/^-?end:/) ? 4200 : 200);
  // A rehearsal leaves no line, whatever is laid out in it.
  if (!clean || rehearsing(campaign.id)) return false;
  const { begins = false, ...where } = extra;
  const lines = journalOf(campaign);
  const on = eveningOn(lines, now);
  if (!on && !begins) return false;
  // A table asked for by its name alone (a test, the shelf) has no heroes to name.
  const sat = (campaign as Partial<Campaign>).heroes;
  const party = on || !sat ? {} : { party: sat.map((hero) => hero.key) };
  store.set(keyOf(campaign), addLine(lines, { at: now, kind, text: clean, ...where, ...party }));
  if (!on) for (const told of beginnings) told(campaign);
  return true;
}

/** «Закончить вечер»: what is opened or noted after it is reading again. False with no evening on. */
export function endEvening(campaign: Campaign, now: number = Date.now()): boolean {
  const lines = journalOf(campaign);
  if (!eveningOn(lines, now)) return false;
  store.set(keyOf(campaign), addLine(lines, { at: now, kind: 'end', text: 'Вечер закончен' }));
  return true;
}

/** The evening was closed by a slip: its end, and the lines `with_` says the same press wrote, go out. */
export function takeBackEnd(campaign: Campaign, with_: (line: JournalLine) => boolean): boolean {
  const lines = journalOf(campaign);
  const end = lines.at(-1);
  if (end?.kind !== 'end') return false;
  store.set(
    keyOf(campaign),
    lines.slice(0, -1).filter((line) => end.at - line.at > 2_000 || !with_(line)),
  );
  return true;
}

/** What was laid on the table by a slip and taken back at once was never shown: its line goes too. */
export function forgetShown(campaign: Campaign, now: number = Date.now()): void {
  const lines = journalOf(campaign);
  const last = lines.at(-1);
  if (last?.kind === 'tv' && now - last.at < 120_000)
    store.set(keyOf(campaign), lines.slice(0, -1));
}

/** Puts back an evening that was taken out of the log. */
export function putBack(campaign: Campaign, evening: readonly JournalLine[]): void {
  store.set(
    keyOf(campaign),
    [...journalOf(campaign), ...evening].sort((a, b) => a.at - b.at),
  );
}

/** Takes an evening out of the log (a try of the book that was not a game), by its first line's time. */
export function dropEvening(campaign: Campaign, start: number): void {
  const kept = evenings(journalOf(campaign)).filter((evening) => evening[0]?.at !== start);
  store.set(keyOf(campaign), kept.flat());
}

/** The log cut into evenings: an evening's end or a pause of six hours starts a new one. Oldest first. */
export function evenings(lines: readonly JournalLine[]): JournalLine[][] {
  const out: JournalLine[][] = [];
  for (const line of lines) {
    const current = out[out.length - 1];
    const last = current?.[current.length - 1];
    if (!current || !last || last.kind === 'end' || line.at - last.at >= EVENING_GAP_MS)
      out.push([line]);
    else current.push(line);
  }
  return out;
}

export interface EveningSummary {
  readonly start: number;
  readonly end: number;
  readonly minutes: number;
  /** The scenes in the order they were opened, a scene once. */
  readonly scenes: readonly string[];
  /** The last scene opened: where the table stopped, and its spread. */
  readonly stopped: { readonly text: string; readonly leaf: string } | null;
  readonly fights: readonly string[];
  readonly shown: number;
  readonly rolls: number;
  readonly notes: readonly string[];
}

export function summarize(evening: readonly JournalLine[]): EveningSummary {
  const first = evening[0]?.at ?? 0;
  const lastAt = evening[evening.length - 1]?.at ?? first;
  const scenes: string[] = [];
  let stopped: EveningSummary['stopped'] = null;
  for (const line of evening) {
    if (line.kind !== 'scene') continue;
    if (!scenes.includes(line.text)) scenes.push(line.text);
    if (line.leaf) stopped = { text: line.text, leaf: line.leaf };
  }
  return {
    start: first,
    end: lastAt,
    minutes: Math.round((lastAt - first) / 60_000),
    scenes,
    stopped,
    fights: evening.filter((l) => l.kind === 'fight').map((l) => l.text),
    shown: evening.filter((l) => l.kind === 'tv').length,
    rolls: evening.filter((l) => l.kind === 'roll').length,
    notes: evening.filter((l) => l.kind === 'note').map((l) => l.text),
  };
}

/**
 * The evening before this one, or the last one once it is over: what «в прошлый раз» tells. Null on
 * a book never played.
 */
export function lastEvening(
  lines: readonly JournalLine[],
  now: number = Date.now(),
): EveningSummary | null {
  const all = evenings(lines);
  const last = all[all.length - 1];
  if (!last || eveningOn(lines, now))
    return all.length > 1 ? summarize(all[all.length - 2] ?? []) : null;
  return summarize(last);
}

/**
 * When the table began this chapter in the evening now going on, and on which scene: the first
 * line of the chapter's story in the last evening (an opening counts as the first scene). Null
 * before then, or when the last evening is over.
 */
export function chapterStart(
  lines: readonly JournalLine[],
  chapter: number,
  now: number = Date.now(),
): { readonly at: number; readonly page: number } | null {
  const all = evenings(lines);
  const last = all[all.length - 1] ?? [];
  if (!eveningOn(lines, now)) return null;
  const first = last.find((l) => l.kind === 'scene' && l.chapter === chapter);
  if (!first) return null;
  const page = /^scene:\d+:(\d+)$/.exec(first.leaf ?? '')?.[1];
  return { at: first.at, page: page === undefined ? 0 : Number(page) };
}

/** Minutes as the book says them: «45 мин», «2 ч 05 мин». */
export function spoken(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${String(m)} мин`;
  return `${String(Math.floor(m / 60))} ч ${String(m % 60).padStart(2, '0')} мин`;
}
