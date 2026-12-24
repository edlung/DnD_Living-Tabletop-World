/**
 * A hero's own path (ADR 0114): what a book wrote for each of its heroes and for every two of them,
 * and what a table has played of it. Nothing here changes a level, an ability, hit points, an item
 * or a roll: a path gives one technique for the adventure, two heroes who kept their word one
 * joint move, both with the DM's consent.
 */

/** One of a hero's two paths. The player reads everything but the DM's part. */
export interface GrowthPath {
  readonly key: string;
  readonly title: string;
  /** What the hero does at the table to open the path. */
  readonly deed: string;
  /** The technique: its name, and what it costs and gives, once an adventure. */
  readonly skill: string;
  readonly effect: string;
  /** Whom the hero hands the experience on to, as a question to the player. */
  readonly gift: string;
  /** What stays with the hero for good after that. */
  readonly echo: string;
  /** The DM's: the story goes on after the choice, after the technique, and in the epilogue. */
  readonly threads: readonly [string, string, string];
  /** The DM's, by a scene's key: where the deed can be played, where the technique fits. */
  readonly deedAt: Readonly<Record<string, string>>;
  readonly skillAt: Readonly<Record<string, string>>;
  /** The DM's, for a hero no book knows: what kind of scene it is played in (ADR 0123). */
  readonly anywhere?: { readonly deed: string; readonly skill: string };
}

export interface HeroGrowth {
  /** The DM's: a small scene that begins the hero's own story. */
  readonly beginning: string;
  readonly paths: readonly [GrowthPath, GrowthPath];
}

/** What two heroes can promise each other, and the joint move a kept word gives. */
export interface Pact {
  readonly title: string;
  /** The question the two of them settle. */
  readonly ask: string;
  /** How the word is tested. */
  readonly trial: string;
  readonly effect: string;
  /** Another move, when the word broke and the two mended it together. */
  readonly mended: { readonly title: string; readonly trial: string; readonly effect: string };
  /** The DM's, by a scene's key: where the joint move fits. */
  readonly at: Readonly<Record<string, string>>;
}

export interface Growth {
  readonly heroes: Readonly<Record<string, HeroGrowth>>;
  /** By the two heroes' keys in alphabetical order, joined by «+». */
  readonly pacts: Readonly<Record<string, Pact>>;
}

/** What a player or the DM wrote down of a moment at the table. */
export interface Memo {
  readonly text: string;
  /** The scene the book was open at, on the DM's device. */
  readonly page?: string;
}

/** A hero's record. `at` is when it last changed; a record with nothing but `at` was taken back. */
export interface HeroRow {
  readonly at: number;
  readonly deeds?: Readonly<Record<string, Memo>>;
  readonly chosen?: string;
  readonly used?: Memo;
  readonly gift?: Memo;
}

/** Two heroes' record: one for the pair, whoever writes it. */
export interface PactRow {
  readonly at: number;
  readonly pact?: Memo;
  readonly strain?: Memo;
  readonly kept?: Memo;
  readonly used?: Memo;
}

export interface GrowthRows {
  readonly heroes: Readonly<Record<string, HeroRow>>;
  readonly pacts: Readonly<Record<string, PactRow>>;
}

export const MEMO_MAX = 240;

/** The two heroes' key: a hero's key may hold a hyphen, never a plus. */
export const pairKey = (a: string, b: string): string => [a, b].sort().join('+');

export const pairOf = (key: string): readonly [string, string] => {
  const [a = '', b = ''] = key.split('+');
  return [a, b];
};

/** The other hero of a pair. */
export const partnerIn = (key: string, hero: string): string => {
  const [a, b] = pairOf(key);
  return a === hero ? b : a;
};
