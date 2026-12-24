import type { Campaign } from '../data.ts';
import type { TvView } from '../link.ts';
import { evening as eveningName } from '../words.ts';
import { recordedOutcomes } from './outcome.ts';
import { evenings, spoken, type JournalLine } from './journal.ts';

/**
 * What the table is told of its own evenings (offline Stage 1610, ADR 0099): «В прошлый раз» when
 * an evening begins, «Итог вечера» when it ends and «Конец истории» after the book's last evening —
 * a card of words on the TV, made from the journal. Only what the table itself saw goes into it:
 * every scene it played, the fights it fought, the clues it found, how it ended, and the moments
 * worth a word — a twenty on the die, a hero back on their feet (playtest 2026-12-09, finding 13:
 * the card was counters and the last few scenes). The DM's notes, the fallen, a roll's number and
 * anything the book only says to the DM stay in the journal.
 */
export type Told = Extract<TvView, { readonly kind: 'told' }>;

export const TOLD_LINES = 6;
export const TOLD_CHARS = 160;
const MOMENTS = 3;

const short = (text: string): string =>
  text.length > TOLD_CHARS ? `${text.slice(0, TOLD_CHARS - 1).trimEnd()}…` : text;

/** Names in a row within `room` characters: all of them, or the first and the last with «…» between. */
export function row(names: readonly string[], sep: string, room: number): string {
  let head = names.length;
  let tail = 0;
  let text = names.join(sep);
  while (text.length > room && head + tail > 2) {
    if (tail === 0) {
      tail = Math.floor(names.length / 2);
      head = names.length - tail - 1;
    } else if (head >= tail) head -= 1;
    else tail -= 1;
    text = [...names.slice(0, head), '…', ...names.slice(names.length - tail)].join(sep);
  }
  return text;
}

/** A line's words on the TV: the scenes may take four rows of a column, the rest three. */
const SCENES = 150;
const REST = 110;
const line = (label: string, names: readonly string[], sep: string, room = REST): string =>
  names.length
    ? `${label}: ${row(
        // «чайник себе.; Вечер»: a name that ends a sentence of its own does not end this one.
        names.map((name) => name.replace(/[.;,]\s*$/, '')),
        sep,
        room - label.length - 2,
      )}`
    : '';

/** A scene's own name from its journal line (`Вечер первый · Тихий причал`); '' for an opening or a finale. */
function sceneName(text: string): string {
  const at = text.indexOf(' · ');
  const name = at < 0 ? '' : text.slice(at + 3);
  // «финал»: how an evening's last page was written down before.
  return name === 'финал' || name === 'конец вечера' ? '' : name;
}

function scenesOf(lines: readonly JournalLine[]): string[] {
  const names: string[] = [];
  for (const line of lines) {
    const name = line.kind === 'scene' ? sceneName(line.text) : '';
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

/** The fights by name, each once, whatever the journal says of their rounds and the fallen. */
function fightsOf(lines: readonly JournalLine[]): string[] {
  const names: string[] = [];
  for (const line of lines) {
    const name =
      line.kind === 'fight'
        ? (/^Бой «(.+?)»/.exec(line.text)?.[1] ??
          (/^Бой не по книге/.test(line.text) ? 'драка не по книге' : undefined))
        : undefined;
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

const rollsOf = (lines: readonly JournalLine[]): number =>
  lines.filter((line) => line.kind === 'roll').length;

/**
 * What the journal marked for the table under a prefix (`clue:`, `end:`), in order; a mark taken
 * back (`-clue:`) takes its name out again.
 */
function marked(lines: readonly JournalLine[], prefix: string): string[] {
  const names: string[] = [];
  for (const { bright } of lines) {
    if (bright?.startsWith(prefix) && !names.includes(bright.slice(prefix.length)))
      names.push(bright.slice(prefix.length));
    else if (bright?.startsWith(`-${prefix}`)) {
      const at = names.indexOf(bright.slice(prefix.length + 1));
      if (at >= 0) names.splice(at, 1);
    }
  }
  return names;
}

/** The moments worth a word: the evening's last few, each once. */
function momentsOf(lines: readonly JournalLine[]): string[] {
  const all = lines
    .map((line) => line.bright ?? '')
    .filter((bright) => bright && !/^-?(clue|end|up):/.test(bright));
  // A level the heroes rose to tonight is what everybody remembers (`grimoire/master/press.ts`).
  const risen = marked(lines, 'up:').slice(-1);
  return [...[...new Set(all)].slice(risen.length - MOMENTS), ...risen];
}

/** Where an evening's last scene was: the chapter and the place whose picture stands behind the words. */
function whereOf(
  campaign: Campaign,
  lines: readonly JournalLine[],
): { title: string; place: string | null } {
  const last = [...lines].reverse().find((line) => line.kind === 'scene' && line.chapter);
  const chapter = campaign.chapters.find((c) => c.number === last?.chapter);
  if (!chapter) return { title: campaign.title, place: null };
  const page = /^scene:\d+:(\d+)$/.exec(last?.leaf ?? '')?.[1];
  const place = [
    page === undefined ? '' : (chapter.pages[Number(page)]?.place ?? ''),
    chapter.place,
  ].find((key) => key in campaign.places);
  return { title: `${eveningName(chapter.number)} · ${chapter.title}`, place: place ?? null };
}

const told = (
  mark: Told['mark'],
  title: string,
  place: string | null,
  lines: string[],
  heroes: Campaign['heroes'] = [],
): Told => ({
  kind: 'told',
  mark,
  title: short(title),
  place,
  lines: lines.filter(Boolean).slice(0, TOLD_LINES).map(short),
  ...(heroes.length ? { heroes: heroes.map((hero) => hero.key) } : {}),
});

/** «В прошлый раз»: where the table went, whom it fought, what it found and where it stopped. */
/** The heroes of that evening, not of this one: a child who was ill then was not there. */
function whoSat(campaign: Campaign, evening: readonly JournalLine[]): Campaign['heroes'] {
  const party = evening.find((line) => line.party)?.party;
  if (!party) return campaign.heroes;
  const roster = campaign.roster ?? campaign.heroes;
  return party.flatMap((key) => roster.find((hero) => hero.key === key) ?? []);
}

export function toldLast(campaign: Campaign, evening: readonly JournalLine[]): Told {
  const scenes = scenesOf(evening);
  const { title, place } = whereOf(campaign, evening);
  return told(
    'last',
    title,
    place,
    [
      line('Побывали', scenes.slice(0, -1), ' → ', SCENES),
      line('Бои', fightsOf(evening), ', '),
      line('Нашли', marked(evening, 'clue:'), ', '),
      outcomeLine(campaign, evening),
      scenes.length ? `Остановились: ${scenes[scenes.length - 1] ?? ''}` : '',
    ],
    whoSat(campaign, evening),
  );
}

/** «Итог вечера»: the same evening told as it ends. */
export function toldTonight(campaign: Campaign, evening: readonly JournalLine[]): Told {
  const rolls = rollsOf(evening);
  const minutes = Math.round(
    ((evening[evening.length - 1]?.at ?? 0) - (evening[0]?.at ?? 0)) / 60_000,
  );
  const { title, place } = whereOf(campaign, evening);
  const dice = rolls ? `бросков: ${String(rolls)}` : '';
  return told(
    'tonight',
    title,
    place,
    [
      minutes >= 10
        ? `За столом: ${[spoken(minutes), dice].filter(Boolean).join(' · ')}`
        : rolls
          ? `Бросков на столе: ${String(rolls)}`
          : '',
      line('Сцены', scenesOf(evening), ' → ', SCENES),
      line('Бои', fightsOf(evening), ', '),
      line('Улики', marked(evening, 'clue:'), ', '),
      outcomeLine(campaign, evening),
      line('Запомнится', momentsOf(evening), '; '),
    ],
    campaign.heroes,
  );
}

/** The evening for the players' phones: what the TV says of it, and when it was. */
export function forPhones(
  told: Told,
  evening: readonly JournalLine[],
  final = false,
): Record<string, unknown> {
  return {
    at: evening[0]?.at ?? 0,
    title: told.title,
    lines: told.lines.slice(0, TOLD_LINES),
    ...(final ? { final: true } : {}),
  };
}

/** «Конец истории»: every evening of the book together, and the heroes who played it. */
export function toldStory(campaign: Campaign, lines: readonly JournalLine[]): Told {
  const all = evenings(lines);
  const minutes = all.reduce(
    (sum, evening) =>
      sum + Math.round(((evening[evening.length - 1]?.at ?? 0) - (evening[0]?.at ?? 0)) / 60_000),
    0,
  );
  const scenes = scenesOf(lines).length;
  const fights = fightsOf(lines).length;
  const rolls = rollsOf(lines);
  return told(
    'story',
    campaign.title,
    null,
    [
      all.length ? `Вечеров за столом: ${String(all.length)}` : '',
      minutes >= 10 ? `Времени в игре: ${spoken(minutes)}` : '',
      scenes ? `Сцен: ${String(scenes)}` : '',
      fights ? `Боёв: ${String(fights)}` : '',
      rolls ? `Бросков на столе: ${String(rolls)}` : '',
      campaign.heroes.length ? `Герои: ${campaign.heroes.map((hero) => hero.name).join(', ')}` : '',
    ],
    campaign.heroes,
  );
}

/** Read anew on a far screen (`remote/screen.ts`): a known mark, short words, a place by key or none. */
export const TOLD_MARKS: Readonly<Record<Told['mark'], string>> = {
  last: 'В прошлый раз',
  tonight: 'Итог вечера',
  story: 'Конец истории',
};

/** Break at a word when possible. Keep each public screen inside the relay's existing limits. */
export function fullPages(title: string, decisions: readonly string[]): Told[] {
  const lines: string[] = [];
  for (const words of decisions) {
    let rest = words.trim();
    while (rest.length > TOLD_CHARS) {
      const blank = rest.lastIndexOf(' ', TOLD_CHARS);
      let end = blank > 0 ? blank : TOLD_CHARS;
      if (/[\uD800-\uDBFF]/.test(rest.charAt(end - 1))) end--;
      lines.push(rest.slice(0, end));
      rest = rest.slice(end).trimStart();
    }
    if (rest) lines.push(rest);
  }
  const pages: Told[] = [];
  const perPage = 3;
  for (let start = 0; start < lines.length; start += perPage) {
    const num =
      lines.length > perPage
        ? ` · ${pages.length + 1} из ${Math.ceil(lines.length / perPage)}`
        : '';
    pages.push(told('tonight', title + num, null, lines.slice(start, start + perPage)));
  }
  return pages;
}

export function outcomePages(campaign: Campaign, lines: readonly JournalLine[]): Told[] {
  return fullPages('Решения стола', recordedOutcomes(campaign, lines));
}
function outcomeLine(campaign: Campaign, lines: readonly JournalLine[]): string {
  const decisions = recordedOutcomes(campaign, lines);
  const full = decisions.join(' · ');
  if (full.length + 15 <= TOLD_CHARS)
    return decisions.length ? 'Чем кончилось: ' + decisions.join('; ') : '';
  return `Решений за вечер — ${decisions.length}. Полный текст на отдельных страницах.`;
}
