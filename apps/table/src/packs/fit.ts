/**
 * Whom a book suits (ADR 0128): what a master reads to choose one for the people who will sit down.
 * Written for every book of the shelf by hand (`campaigns/interface/table-fit.json`), without a word
 * its pitch does not already say, since a player's phone shows the same shelf.
 */
export interface Fit {
  /** The tables the book plays best at, among those it is written for. */
  readonly best: readonly number[];
  /** What the book is good for, the strongest first. */
  readonly want: readonly Want[];
  /** A sentence: whom it suits and what sort of evenings it has. */
  readonly for: string;
  /** What follows «Лучше взять другую, если…». */
  readonly not: string;
  /** What changes at a table of so many («3», «6-8»), after «Втроём:». */
  readonly at: Readonly<Record<string, string>>;
  /** What the book asks of its master, after «Мастеру:». */
  readonly master: string;
}

/** «Хотим…»: the wishes the shelf knows, in the words of its sentence. */
export const WANTS = [
  ['first', 'начать с простого'],
  ['riddle', 'разгадать тайну'],
  ['talk', 'поговорить'],
  ['dare', 'приключений'],
  ['fight', 'подраться'],
  ['fear', 'испугаться'],
  ['laugh', 'посмеяться'],
  ['make', 'придумывать'],
  ['heart', 'доброго'],
] as const;
export type Want = (typeof WANTS)[number][0];

const KNOWN = new Set<unknown>(WANTS.map(([want]) => want));
const words = (value: unknown): string => (typeof value === 'string' ? value : '');

/** A book's own words of whom it suits, or null: older packs and a master's own story have none. */
export function fitOf(value: unknown): Fit | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  const told = words(raw['for']);
  if (!told) return null;
  const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  const at = typeof raw['at'] === 'object' && raw['at'] !== null ? raw['at'] : {};
  return {
    best: list(raw['best']).filter((n): n is number => typeof n === 'number'),
    want: list(raw['want']).filter((want): want is Want => KNOWN.has(want)),
    for: told,
    not: words(raw['not']),
    at: Object.fromEntries(
      Object.entries(at).filter((pair): pair is [string, string] => typeof pair[1] === 'string'),
    ),
    master: words(raw['master']),
  };
}

const TOGETHER = [
  ...['', 'в одиночку', 'вдвоём', 'втроём', 'вчетвером'],
  ...['впятером', 'вшестером', 'всемером', 'ввосьмером'],
];
/** «вчетвером»; a table past eight does not sit down here. */
export const together = (players: number): string => TOGETHER[players] ?? '';

/** «Втроём». */
export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** What the book says of a table of so many, or ''. */
export function noteAt(fit: Fit, players: number): string {
  for (const [key, note] of Object.entries(fit.at)) {
    const [from = 0, to = from] = key.split('-').map(Number);
    if (players >= from && players <= to) return note;
  }
  return '';
}

/** «вчетвером или впятером», «втроём, вчетвером или впятером». */
export function bestWords(fit: Fit): string {
  const all = fit.best.map(together);
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} или ${all.at(-1) ?? ''}` : (all[0] ?? '');
}

/** «втроём», «вшестером и больше»: a range of tables as the title page names it. */
export function tableOf(key: string, sizes: readonly number[]): string {
  const [from = 0, to = from] = key.split('-').map(Number);
  if (from === to) return together(from);
  return to >= Math.max(...sizes)
    ? `${together(from)} и больше`
    : `${together(from)}–${together(to)}`;
}
