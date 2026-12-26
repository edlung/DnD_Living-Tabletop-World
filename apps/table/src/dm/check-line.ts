import type { Check, Page, Step } from '../data.ts';
import { fold, stemsOf, wordAt } from '../stem.ts';
import { optionName, waysOf } from './evening-extras.ts';

/**
 * A scene's check in the book's own words (`check.line`) and the «Проверка» steps that send the
 * master to it: «Провал — на карточке проверки». The card of such a step says what the step
 * promised, failure and conditions, and leaves out what the step has said already. Nothing is
 * reworded: the line is only cut where a sentence ends or an outcome begins.
 */
export type Tone = 'won' | 'lost' | 'rule';
export interface CheckWords {
  readonly tone: Tone;
  readonly text: string;
}
/** What a step's card says of the line. */
export interface CheckCard {
  readonly open: readonly CheckWords[];
  /** The scene's other checks and its long rules: at hand, not in the way. */
  readonly more: readonly CheckWords[];
}
const NOTHING: CheckCard = { open: [], more: [] };

const SENDS = /карточк[еи] проверки|в проверке сцены|из карточки/i;
/** Whether a step leaves something to the check's card. */
export const sendsToCard = (step: Step | undefined): boolean =>
  step?.kind === 'roll' && SENDS.test(step.text ?? '');

const WON = /^(?:при |если )?(?:успе[хш]|удач|удалось|вышло|получилось|справились)/i;
const LOST =
  /^(?:при |если )?(?:неудач|неуспе|провал|промах|не (?:удалось|вышло|получилось|справились))/i;
const ODDS = /преимуществ|помех/i;
/** A sentence that opens a thought of its own, whatever stood before it: «Кладовая: …». */
const APART =
  /^(?:без (?:броска|проверки)|вместо|проверки нет|бросков нет|[^.:—«]{2,40}(?: \([^)]*\))?: )/i;
/** Rules longer than this would push the failure out of sight. */
const MUCH = 420;

const toneOf = (text: string): Tone => (LOST.test(text) ? 'lost' : WON.test(text) ? 'won' : 'rule');

/** A sentence, or the half of one that tells an outcome. */
interface Bit {
  readonly text: string;
  readonly tone: Tone;
  /** It goes on with what the bit before it says. */
  readonly on: boolean;
}

/** The line cut at its sentences and outcomes, never inside «…» or brackets. */
function cut(line: string): string[] {
  const bits: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < line.length; i += 1) {
    const at = line[i] ?? '';
    if ('«(„'.includes(at)) depth += 1;
    else if ('»)“'.includes(at)) depth = Math.max(0, depth - 1);
    if (depth || !/\s/.test(line[i + 1] ?? '')) continue;
    const rest = line.slice(i + 1).trimStart();
    const ends = /[.!?…]$|[.!?…][»)]$/.test(line.slice(from, i + 1));
    const next = ends && /^[^а-яёa-z]/.test(rest);
    const outcome = /[;:,]/.test(at) && toneOf(rest) !== 'rule' && !/^если /i.test(rest);
    const without = at === ';' && /^без (?:броска|проверки)/i.test(rest);
    if (!next && !outcome && !without) continue;
    bits.push(line.slice(from, i + 1));
    from = i + 1;
  }
  bits.push(line.slice(from));
  return bits.map((bit) => bit.trim()).filter(Boolean);
}

const bitsOf = (check: Check): Bit[] =>
  cut(check.line).map((text, i): Bit => {
    const tone = toneOf(text);
    const apart = APART.test(text) || ODDS.test(text) || names(check, text).length > 0;
    return { text, tone, on: i > 0 && tone === 'rule' && !apart };
  });

const SAID = 0.8;
const NUMBERS = /\d+/g;
/** Whether these words stand in a text already, near enough word for word. */
function said(words: string, text: string): boolean {
  const all = fold(text);
  if (ODDS.test(words) && !ODDS.test(all)) return false;
  if ((words.match(NUMBERS) ?? []).some((n) => !wordAt(all, n))) return false;
  const stems = [...new Set(stemsOf(words, 4))];
  const there = stems.filter((part) => wordAt(all, part.slice(0, 7)) !== null).length;
  return there >= stems.length * SAID;
}

const textOf = (step: Step): string => [step.when, step.text].filter(Boolean).join(' ');

/** The skill's own name, «Внимательность», or the whole way when it has none. */
const nameOf = (way: string): string => /\((.+)\)$/.exec(way)?.[1] ?? way;
const names = (check: Check, text: string): string[] =>
  (check.options ?? [])
    .map((option) => nameOf(optionName(option.check) ?? '\n'))
    .filter((name) => text.includes(name));

/** The difficulties a text says: «Сл 13». */
const hard = (text: string): string[] => [...text.matchAll(/Сл\s?(\d+)/g)].map(([, dc = '']) => dc);

/** Whose words each bit is: a bit that names another step's skill opens that step's part of the line. */
function othersOf(
  check: Check,
  bits: readonly Bit[],
  step: Step,
  rolls: readonly Step[],
): boolean[] {
  const mine = names(check, textOf(step));
  // A step that names no skill («Балкон, Сл 13») is about the whole line.
  if (!mine.length) return bits.map(() => false);
  const rest = rolls.filter((other) => other !== step).map(textOf);
  const own = hard(textOf(step));
  let away = false;
  return bits.map((bit) => {
    const named = names(check, bit.text);
    if (!named.length) return away;
    const dcs = hard(bit.text);
    // Two steps may try one skill: the difficulty says whose the words are.
    const theirs = rest.some(
      (text) =>
        names(check, text).some((name) => named.includes(name)) &&
        (!dcs.length || dcs.some((dc) => hard(text).includes(dc))),
    );
    const ours =
      named.some((name) => mine.includes(name)) &&
      (!dcs.length || !theirs || dcs.some((dc) => own.includes(dc)));
    if (ours) away = false;
    else if (theirs) away = true;
    return away;
  });
}

type Way = NonNullable<Check['options']>[number];
/**
 * The ways a step offers: those it names, all of them when it names none. A line may set one skill
 * two difficulties («Сл 13; Сл 15, если опоздали»): of these only the ones the step itself says.
 */
export function waysNamed(check: Check | null | undefined, step: Step | undefined): readonly Way[] {
  const text = step?.text ?? '';
  const all = waysOf(check);
  const named = all.filter((way) => text.includes(optionName(way.check) ?? '\n'));
  const ways = named.length ? named : all;
  const numbers: readonly string[] = text.match(NUMBERS) ?? [];
  const told = (way: Way): boolean => numbers.includes(String(way.dc));
  return ways.filter(
    (way) =>
      told(way) ||
      !ways.some((other) => told(other) && optionName(other.check) === optionName(way.check)),
  );
}

const upper = (text: string): string => text.replace(/^[а-яё]/, (letter) => letter.toUpperCase());
/** Bits as paragraphs: one that goes on stays with the one before it, when that one is there. */
function paragraphs(bits: readonly Bit[], keep: (i: number) => boolean): CheckWords[] {
  const out: { tone: Tone; text: string }[] = [];
  bits.forEach((bit, i) => {
    if (!keep(i)) return;
    const last = out[out.length - 1];
    if (bit.on && last && keep(i - 1)) last.text = `${last.text} ${bit.text}`;
    else out.push({ tone: bit.tone, text: upper(bit.text) });
  });
  return out.map(({ tone, text }) => ({ tone, text: text.replace(/[;:,]$/, '.') }));
}

/** What the card of a «Проверка» step says of its scene's check, beside the step's own words. */
export function checkWords(page: Page | undefined, step: Step | undefined): CheckCard {
  const check = page?.check;
  // A story of the master's own tells it in the step (ADR 0124).
  if (!check?.line || step?.kind !== 'roll' || step.ways?.length) return NOTHING;
  const bits = bitsOf(check);
  const steps = page?.steps ?? [];
  if (!sendsToCard(step)) {
    // A step that says all itself: only an advantage or a disadvantage no step of the scene names.
    if (steps.some((other) => ODDS.test(textOf(other)))) return NOTHING;
    return { open: paragraphs(bits, (i) => ODDS.test(bits[i]?.text ?? '')), more: [] };
  }
  const rolls = steps.filter((other) => other.kind === 'roll');
  const away = othersOf(check, bits, step, rolls);
  const fresh = bits.map((bit) => bit.tone === 'lost' || !said(bit.text, textOf(step)));
  const told = paragraphs(bits, (i) => fresh[i] === true && !away[i]);
  // The failure first: it is what the step sends for, and what a waiting table needs at once.
  const lost = (words: CheckWords): boolean => words.tone === 'lost';
  const open = [...told.filter(lost), ...told.filter((words) => !lost(words))];
  const others = paragraphs(bits, (i) => away[i] === true);
  const rule = (words: CheckWords): boolean => words.tone === 'rule' && !ODDS.test(words.text);
  const long = open.filter(rule).reduce((sum, words) => sum + words.text.length, 0) > MUCH;
  // Without a failure of its own the line's rules are all the card has: they stay open.
  if (!told.some(lost) || !long) return { open, more: others };
  return { open: open.filter((words) => !rule(words)), more: [...open.filter(rule), ...others] };
}
