import type { Campaign, Hero } from '../data.ts';
import { faceName } from '../faces.ts';
import { bookOf } from '../groups.ts';
import { store } from '../html.ts';
import { untell, type OwnCode } from '../own-code.ts';
import { worldOf, type OwnHero } from '../own-heroes.ts';
import { fromBase64Url } from '../player/hero-code.ts';
import { ownBook } from './keep.ts';
import { dressedAs } from './told.ts';
import { STORY_ID } from './types.ts';
import { wears } from './worn.ts';

/**
 * A hero of a master's own story in a phone that has no such book (ADR 0124). The code says whose binding the
 * story wears and which campaign of the library its heroes are from; the phone opens those itself.
 */
const encode = (value: unknown): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
function decode(code: string): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(code)));
  } catch {
    return null;
  }
}
const BOOK = /^[a-z0-9][a-z0-9-]{0,63}$/;
const book = (x: unknown): x is string => typeof x === 'string' && BOOK.test(x);

/** Whose story a hero's code is of: the last part of its address (`dm/atlas.ts`). */
export interface StoryWord {
  readonly id: string;
  readonly title: string;
  readonly wears: string;
  readonly from: string;
}
/** The heroes are most often of the campaign whose binding the story wears: then it is named once. */
const wordOf = ({ id, title, mine }: Campaign): readonly unknown[] => [
  ...[bookOf(id), title, mine?.wears ?? ''],
  mine?.from === mine?.wears ? 0 : (mine?.from ?? ''),
];
function readWord([id, title, worn, whose]: readonly unknown[]): StoryWord | null {
  const from = whose === 0 ? worn : whose;
  return typeof id === 'string' &&
    STORY_ID.test(id) &&
    typeof title === 'string' &&
    title.length <= 200 &&
    book(worn) &&
    book(from)
    ? { id, title, wears: worn, from }
    : null;
}
export const storyPart = (campaign: Campaign): string => encode(wordOf(campaign));
export function readStoryPart(code: string | undefined): StoryWord | null {
  const value = code ? decode(code) : null;
  return Array.isArray(value) ? readWord(value as unknown[]) : null;
}

/** The short code of a card on the TV: a written hero by the campaign it is from, an own one in a few words. */
export function storySeat(campaign: Campaign, hero: Hero): string {
  if (!hero.own) return encode([3, ...wordOf(campaign), hero.key]);
  const { key, name, build, face, shield } = hero.own;
  const { level, plain, magic, armed } = worldOf(campaign);
  return encode([
    ...[4, ...wordOf(campaign), key, name, build, faceName(face)],
    shield === undefined ? null : shield,
    [level, Number(plain), Number(magic), Number(armed)],
  ]);
}
export type StorySeat =
  | { readonly story: StoryWord; readonly hero: string }
  | {
      readonly story: StoryWord;
      readonly own: OwnHero;
      readonly world: NonNullable<OwnCode['world']>;
    };
export function readStorySeat(code: string): StorySeat | null {
  const value = decode(code);
  if (!Array.isArray(value)) return null;
  const [kind, ...rest] = value as unknown[];
  const story = readWord(rest);
  if (!story) return null;
  if (kind === 3) return book(rest[4]) ? { story, hero: rest[4] } : null;
  if (kind !== 4) return null;
  const [, , , , k, n, b, f, s, world] = rest;
  const own = untell({ k, n, b, f, ...(typeof s === 'boolean' ? { s } : {}) });
  const [level, plain, magic, armed] = Array.isArray(world) ? (world as unknown[]) : [];
  return own && typeof level === 'number' && Number.isInteger(level) && level >= 1 && level <= 20
    ? { story, own, world: { level, plain: plain === 1, magic: magic === 1, armed: armed === 1 } }
    : null;
}

const told = (id: string): string => `toldstory:${id}`;
/** What this phone was told of a story when its hero was opened: the shelf knows the hero again. */
export function storyTold(id: string): StoryWord | null {
  const kept = store.get<Partial<StoryWord> | null>(told(id), null);
  return kept ? readWord([kept.id, kept.title, kept.wears, kept.from]) : null;
}

/** The story as a phone knows it: its name, its binding, and the heroes who may be asked for. */
export async function storyOnPhone(
  story: StoryWord,
  open: (id: string) => Promise<Campaign>,
): Promise<Campaign> {
  wears(story.id, story.wears);
  if (!ownBook(story.id)) store.set(told(story.id), story);
  const [wearing, whose] = await Promise.all(
    [story.wears, story.from].map((id) => open(id).catch(() => null)),
  );
  return {
    ...dressedAs(story, wearing ?? null),
    heroes: whose?.heroes ?? [],
    ...(whose?.noDeathSaves ? { noDeathSaves: true } : {}),
  };
}
