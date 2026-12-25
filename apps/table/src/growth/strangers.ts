import type { Campaign } from '../data.ts';
import type { OwnHero } from '../own-heroes.ts';
import { bookOf } from '../groups.ts';
import { figureName } from '../short-names.ts';
import { wovenFor } from '../studio/sheets.ts';
import { GIVEN_WORDS } from './given-words.ts';
import { TALES, type Tale } from './tales.ts';
import { pairKey, type Growth, type GrowthPath, type HeroGrowth, type Pact } from './types.ts';

/**
 * Paths for the heroes a table has of its own (ADR 0123). The book's own words are a file of the pack;
 * a stranger's are chosen here from the tales any table may use, and laid beside the book's, so
 * everything that reads `Campaign.growth` — the phone, the pages, the paper, the evening's end —
 * knows them without knowing whose they are.
 */
const numberOf = (key: string): number => Number(/^own-(\d+)$/.exec(key)?.[1] ?? 0);

/** The tale of a hero: the one chosen, or the next in turn, so that two strangers have two. */
export const taleOf = (own: Pick<OwnHero, 'key' | 'tale'>): Tale =>
  TALES.find((tale) => tale.id === own.tale) ??
  TALES[Math.max(0, numberOf(own.key) - 1) % TALES.length] ??
  TALES[0];

/** A tale nobody of these has yet, the next after `last`; the next one again when all are taken. */
export function freshTale(others: readonly Pick<OwnHero, 'key' | 'tale'>[], last?: Tale): string {
  const taken = new Set(others.map((own) => taleOf(own).id));
  const from = last ? TALES.indexOf(last) + 1 : 0;
  const inTurn = [...TALES.slice(from), ...TALES.slice(0, from)];
  return (inTurn.find((tale) => !taken.has(tale.id)) ?? inTurn[0] ?? TALES[0]).id;
}

/** Paths written for this hero in this very book come before any tale (ADR 0126). */
function growthOf(own: OwnHero, book: string | undefined): HeroGrowth {
  const woven = wovenFor(own.face, book);
  if (woven) return woven;
  const name = figureName(own.name);
  const called = (text: string): string => text.replaceAll('{имя}', name);
  const tale = taleOf(own);
  const path = ({
    threads: [first, second, last],
    ...rest
  }: Tale['paths'][number]): GrowthPath => ({
    ...rest,
    threads: [called(first), called(second), called(last)],
    ...{ deedAt: {}, skillAt: {} },
  });
  const [one, other] = tale.paths;
  return { beginning: called(tale.beginning), paths: [path(one), path(other)] };
}

/** Which of the words a pair gives: a stranger has another one for everybody at the table. */
function wordOf(a: string, b: string, written: readonly string[]): Pact {
  const [low, high] = [numberOf(a), numberOf(b)].sort((x, y) => x - y) as [number, number];
  // Two strangers: 1+2, 1+3, 2+3, 1+4… one after another. One, with a hero of the book: by the
  // place that hero has in it, begun further on for the next stranger.
  const place = low
    ? ((high - 1) * (high - 2)) / 2 + low - 1
    : 4 + high + Math.max(0, written.indexOf(numberOf(a) ? b : a));
  return { ...(GIVEN_WORDS[place % GIVEN_WORDS.length] ?? GIVEN_WORDS[0]), at: {} };
}

/** The book's paths and words with the strangers' beside them; a book without any stays without. */
export function withStrangers(
  growth: Growth | null | undefined,
  campaign: Pick<Campaign, 'heroes'> & Partial<Pick<Campaign, 'id'>>,
  strangers: readonly OwnHero[],
): Growth | null | undefined {
  if (!growth || !strangers.length) return growth;
  const written = campaign.heroes.filter((hero) => !hero.own).map((hero) => hero.key);
  const book = campaign.id === undefined ? undefined : bookOf(campaign.id);
  const heroes = Object.fromEntries(strangers.map((own) => [own.key, growthOf(own, book)]));
  const pacts: Record<string, Pact> = {};
  strangers.forEach(({ key }, i) => {
    for (const other of [...written, ...strangers.slice(i + 1).map((own) => own.key)])
      pacts[pairKey(key, other)] = wordOf(key, other, written);
  });
  return { heroes: { ...growth.heroes, ...heroes }, pacts: { ...growth.pacts, ...pacts } };
}

/** For a phone that has no book: the hero's own path is known all the same. */
export const NO_BOOK: Growth = { heroes: {}, pacts: {} };
