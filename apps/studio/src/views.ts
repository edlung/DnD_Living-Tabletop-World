import type { Tie } from './book.ts';
import { TRIES, type HeroRecord, type JobKind, type Who } from './types.ts';

/**
 * Who reads what of a hero (ADR 0126 §3). Each view names its fields one by one: a new field of the record is
 * seen by nobody until it is written here.
 */
const left = (hero: HeroRecord, kind: JobKind): number =>
  Math.max(0, TRIES[kind] - hero.tries[kind]);

/** The player with the pen: all of their own hero, and nothing that only the master may know. */
export const playerView = (hero: HeroRecord, ties: readonly Tie[]) => ({
  ...{ id: hero.id, book: hero.book, table: hero.table, stand: hero.stand },
  ...{ who: hero.who, portraits: hero.portraits, chosen: hero.chosen, story: hero.story },
  ...{ word: hero.word, seat: hero.stand === 'seated' ? hero.seat : '' },
  jobs: { portrait: hero.jobs.portrait ?? null, story: hero.jobs.story ?? null },
  left: { portrait: left(hero, 'portrait'), story: left(hero, 'story') },
  ties: ties.map(({ key, kind, name }) => ({ key, kind, name })),
});

const isIn = (hero: HeroRecord): boolean => hero.stand === 'taken' || hero.stand === 'seated';

/** The master of the code: the same, and the hero's other side. */
export const masterView = (hero: HeroRecord, ties: readonly Tie[]) => ({
  ...playerView(hero, ties),
  // With the player again, what was made of the hero may be of another hero than this one.
  ...{ changed: hero.changed, figure: isIn(hero) && hero.figure },
  woven: isIn(hero) ? hero.woven : null,
  jobs: {
    ...{ portrait: hero.jobs.portrait ?? null, story: hero.jobs.story ?? null },
    ...{ figure: hero.jobs.figure ?? null, paths: hero.jobs.paths ?? null },
  },
  left: {
    ...{ portrait: left(hero, 'portrait'), story: left(hero, 'story') },
    ...{ figure: left(hero, 'figure'), paths: left(hero, 'paths') },
  },
});

/** Any device of the table, by the hero's number: a hero who sits there, as everybody may see them. */
export const openView = (hero: HeroRecord) => ({
  ...{ id: hero.id, book: hero.book, figure: hero.figure },
  ...{ about: hero.story?.about ?? '', story: hero.story?.story ?? '' },
  paths: (hero.woven?.paths ?? []).map(({ key, title, deed, skill, effect, gift, echo }) => ({
    ...{ key, title, deed, skill, effect, gift, echo },
  })),
});

const clean = (value: unknown, most: number): string =>
  typeof value === 'string'
    ? value
        .normalize('NFC')
        // Control characters and marks that turn a line about have no business in a name or a story.
        .replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? '\n' : ' '))
        .replace(/[^\S\n]+/g, ' ')
        .replace(/ ?\n ?/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, most)
    : '';
const line = (value: unknown, most: number): string => clean(value, most).replace(/\n+/g, ' ');

export const MOST = {
  name: 40,
  trade: 140,
  look: 600,
  idea: 600,
  about: 600,
  story: 2600,
  word: 240,
};

export function readWho(value: unknown): Who | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const build = line(v['build'], 40);
  const tie = line(v['tie'], 64);
  if ((v['gender'] !== 'm' && v['gender'] !== 'f') || !/^[a-z][a-z0-9-]*$/.test(build)) return null;
  return {
    ...{ name: line(v['name'], MOST.name), gender: v['gender'], build },
    ...{ trade: line(v['trade'], MOST.trade), tie: /^[a-z0-9-]*$/.test(tie) ? tie : '' },
    ...{ look: clean(v['look'], MOST.look), idea: clean(v['idea'], MOST.idea) },
  };
}

/** The player mends the words; whom the story is tied to stays as it was written. */
export function readWords(value: unknown): { about: string; story: string } | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const about = clean(v['about'], MOST.about);
  const story = clean(v['story'], MOST.story);
  return about && story ? { about, story } : null;
}
export const readWord = (value: unknown): string => clean(value, MOST.word);
