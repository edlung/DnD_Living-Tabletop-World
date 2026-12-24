import type { Campaign, Chapter } from '../data.ts';
import { store } from '../html.ts';
import { eveningOn, evenings, journalOf, write, type JournalLine } from './journal.ts';

const keyOf = (campaign: Campaign): string => 'outcomes:' + campaign.id;
const keyFor = (chapter: Chapter, index: number): string =>
  `${String(chapter.number)}:${String(index)}`;
const outcomesOf = (campaign: Campaign): string[] => store.get<string[]>(keyOf(campaign), []);
const ownKey = (campaign: Campaign, chapter: Chapter) =>
  `${keyOf(campaign)}:own:${String(chapter.number)}`;

export function happened(condition: string): string {
  const words = condition
    .trim()
    .replace(/^если\s+/i, '')
    .replace(/[.;]+$/, '');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Re-read historical outcomes in order, including journals made before groups were exclusive. */
export function recordedOutcomes(
  campaign: Campaign,
  lines: readonly JournalLine[],
  onlyChapter?: number,
): string[] {
  const selected = new Set<string>();
  let sceneChapter: number | undefined;
  for (const line of lines) {
    if (line.kind === 'scene') sceneChapter = line.chapter;
    const inChapter = line.chapter ?? sceneChapter;
    if (onlyChapter !== undefined && inChapter !== undefined && onlyChapter !== inChapter) continue;
    const bright = line.bright;
    if (bright?.startsWith('-end:')) selected.delete(bright.slice(5));
    if (!bright?.startsWith('end:')) continue;
    const words = bright.slice(4);
    const chapter = campaign.chapters.find(
      (c) =>
        (inChapter === undefined || inChapter === c.number) &&
        c.consequences?.some((o) => happened(o.if) === words),
    );
    const choices = chapter?.consequences ?? [];
    const group = choices.find((o) => happened(o.if) === words)?.group;
    if (group) for (const o of choices) if (o.group === group) selected.delete(happened(o.if));
    selected.add(words);
  }
  return [...selected];
}

/** What the table said of an evening's turns: now, before, and whether the evening is closed. */
export function selection(campaign: Campaign, chapter: Chapter) {
  const log = journalOf(campaign);
  const prior = outcomesOf(campaign);
  const own = store.get<string>(ownKey(campaign, chapter), '');
  const choices = chapter.consequences ?? [];
  const saved = new Set<string>();
  for (const key of prior) {
    const option = choices.find((_, index) => keyFor(chapter, index) === key);
    if (!option) continue;
    if (option.group)
      for (const other of choices)
        if (other.group === option.group) saved.delete(happened(other.if));
    saved.add(happened(option.if));
  }
  if (own) saved.add(own);
  const on = eveningOn(log);
  const nights = evenings(log);
  const last = nights.at(-1) ?? [];
  const visited = (night: readonly JournalLine[]) =>
    night.some((l) => l.chapter === chapter.number);
  const archived = !on && visited(last);
  const previous = nights.slice(0, -1).reverse().find(visited);
  const earlier = previous ? recordedOutcomes(campaign, previous, chapter.number) : [...saved];
  const current = on || archived ? recordedOutcomes(campaign, last, chapter.number) : [...saved];
  return { prior, own, on, archived, current, earlier };
}

export function outcomeAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (!['outcome', 'outcome-own', 'outcome-remove'].includes(act)) return false;
  const chapter = campaign.chapters.find((c) => String(c.number) === target.dataset['chapter']);
  if (!chapter) return true;
  const { current, own, prior, archived } = selection(campaign, chapter);
  if (archived) return true;
  const record = (words: string, keep: boolean) =>
    write(campaign, 'note', (keep ? 'Чем кончилось: ' : 'Отметка снята: ') + words, {
      chapter: chapter.number,
      bright: (keep ? 'end:' : '-end:') + words,
    });
  if (act !== 'outcome') {
    const input = target.closest('.own-outcome')?.querySelector('textarea');
    const words = act === 'outcome-remove' ? '' : (input?.value ?? '').trim().replace(/\s+/g, ' ');
    if (input && words.length > 4000) {
      input.setCustomValidity('Сократите исход до 4000 знаков. Текст остался в поле.');
      input.reportValidity();
      return false;
    }
    if (!words && act !== 'outcome-remove') return true;
    if (own && own !== words && current.includes(own)) record(own, false);
    store.set(ownKey(campaign, chapter), words);
    if (words && !current.includes(words)) record(words, true);
    return true;
  }
  const options = chapter.consequences ?? [];
  const index = Number(target.dataset['line']);
  const line = options[index];
  if (!line) return true;
  const words = happened(line.if);
  const keep = !current.includes(words);
  const marks = new Set(prior);
  if (keep && line.group) {
    for (const [i, other] of options.entries()) {
      if (i === index || other.group !== line.group) continue;
      marks.delete(keyFor(chapter, i));
      if (current.includes(happened(other.if))) record(happened(other.if), false);
    }
  }
  if (keep) marks.add(keyFor(chapter, index));
  else marks.delete(keyFor(chapter, index));
  store.set(keyOf(campaign), [...marks]);
  record(words, keep);
  return true;
}
