import { plural } from './words.ts';

/**
 * A book's length in one form (playtest 2026-12-09, finding 20): «8 вечеров · по 3 часа». The
 * books' briefs write it as their authors did — «8 сессий; 180 минут: …», «12 вечеров по 2,5–3,5
 * часа», «Около трёх часов» — and the shelf showed each as written.
 */
const NUMBER_WORDS: Readonly<Record<string, number>> = {
  двух: 2,
  трех: 3,
  четырех: 4,
  пяти: 5,
  десяти: 10,
  пятнадцати: 15,
  двадцати: 20,
  тридцати: 30,
};
const WORDS = Object.keys(NUMBER_WORDS).join('|');
const N = String.raw`\d+(?:,\d+)?`;

const number = (text: string): number => NUMBER_WORDS[text] ?? Number(text.replace(',', '.'));
const written = (n: number): string => String(n).replace('.', ',');
const hoursWord = (n: number): string =>
  Number.isInteger(n) ? plural(n, 'час', 'часа', 'часов') : 'часа';

/** Minutes as the table says them: 3 часа, 2,5 часа, 2 ч 45 мин. */
function span(minutes: number): { text: string; hours: number | null } {
  if (minutes % 30 === 0) {
    const hours = minutes / 60;
    return { text: `${written(hours)} ${hoursWord(hours)}`, hours };
  }
  return { text: `${String(Math.floor(minutes / 60))} ч ${String(minutes % 60)} мин`, hours: null };
}

/** How long one evening is, as the brief says it; null when it says no time. */
function eveningTime(text: string): string | null {
  const about = /около\s/.test(text);
  const range = new RegExp(`(${N})\\s*[–-]\\s*(${N})\\s*час`).exec(text);
  if (range?.[1] && range[2]) return `${range[1]}–${range[2]} часа`;
  const hours = new RegExp(`(${N}|${WORDS})\\s+час[а-я]*(?:\\s+(\\d+|${WORDS})\\s+минут)?`).exec(
    text,
  );
  const minutes = /(\d+)\s*минут/.exec(text);
  // «150–180 минут»: a range of minutes before any hours.
  const spread = /(\d+)\s*[–-]\s*(\d+)\s*минут/.exec(text);
  if (spread?.[1] && spread[2] && spread.index <= (hours ? hours.index : Infinity)) {
    const [from, to] = [Number(spread[1]), Number(spread[2])];
    return from % 30 === 0 && to % 30 === 0
      ? `${written(from / 60)}–${written(to / 60)} часа`
      : `${String(from)}–${String(to)} мин`;
  }
  const hoursAt = hours ? hours.index : Infinity;
  const total =
    hours?.[1] && hoursAt <= (minutes ? minutes.index : Infinity)
      ? Math.round(number(hours[1]) * 60) + (hours[2] ? number(hours[2]) : 0)
      : minutes?.[1]
        ? Number(minutes[1])
        : null;
  if (total === null || !Number.isFinite(total) || total <= 0) return null;
  const said = span(total);
  if (!about) return said.text;
  // «Около 3 часов»: the genitive after «около».
  return said.hours === null
    ? `около ${said.text}`
    : `около ${written(said.hours)} ${Number.isInteger(said.hours) ? plural(said.hours, 'часа', 'часов', 'часов') : 'часа'}`;
}

/**
 * «8 вечеров · по 3 часа» from a brief's line; the line's own first sentence when it names no
 * count of evenings.
 */
export function lengthLine(duration: string): string {
  const text = duration.toLowerCase().replace(/ё/g, 'е');
  const counted = /(\d+)\s+(?:сесси|вечер|встреч)/.exec(text);
  const count = counted?.[1] ? Number(counted[1]) : /один вечер/.test(text) ? 1 : null;
  if (count === null) return duration.split('.')[0] ?? '';
  const evenings = `${String(count)} ${plural(count, 'вечер', 'вечера', 'вечеров')}`;
  const time = eveningTime(text.slice(counted ? counted.index + counted[0].length : 0));
  if (!time) return evenings;
  return `${evenings} · ${count === 1 || time.startsWith('около') ? '' : 'по '}${time}`;
}

/** The brief's whole line with its head in the one form: what follows the colon stays. */
export function lengthFact(duration: string | undefined): string | undefined {
  if (!duration) return duration;
  const line = lengthLine(duration);
  const colon = duration.indexOf(':');
  if (line === (duration.split('.')[0] ?? '')) return duration;
  return colon < 0 ? line : `${line}:${duration.slice(colon + 1)}`;
}
