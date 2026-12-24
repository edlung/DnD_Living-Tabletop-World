import { evenings, type JournalLine } from './dm/journal.ts';
import { plural } from './words.ts';

const day = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

/** What a group has played, from its journal. */
export function played(lines: readonly JournalLine[]): string {
  const all = evenings(lines);
  const last = all[all.length - 1];
  const at = last?.[last.length - 1]?.at;
  if (!all.length || at === undefined) return 'ещё не играли';
  return `${String(all.length)} ${plural(all.length, 'вечер', 'вечера', 'вечеров')}, последний ${day(at)}`;
}
