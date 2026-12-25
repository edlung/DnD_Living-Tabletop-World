/** What the studio keeps and says of a hero painted and written for one player (ADR 0126). */
export type JobKind = 'portrait' | 'story' | 'figure' | 'paths';
export const JOB_KINDS: readonly JobKind[] = ['portrait', 'story', 'figure', 'paths'];

/** `limit`: the month's money is spent; `code`: the code has no more heroes. */
export type JobState = 'busy' | 'done' | 'failed' | 'refused' | 'limit' | 'code';
export interface Job {
  readonly state: JobState;
  readonly at: number;
}

/** Who the hero is, in the player's own words. */
export interface Who {
  readonly name: string;
  readonly gender: 'm' | 'f';
  /** One of the client's builds, and what the client calls it. */
  readonly build: string;
  readonly trade: string;
  readonly look: string;
  readonly idea: string;
  /** Whom or what in the book the hero knows: a person's or a place's key, '' for the writer's choice. */
  readonly tie: string;
}
export interface Story {
  /** A few sentences for the sheet and the table. */
  readonly about: string;
  readonly story: string;
  /** Whom or what in the book the story is tied to. */
  readonly tie: string;
}

export interface Prompt {
  readonly scene: string;
  readonly text: string;
}
/** One of the hero's two paths, as the client's `GrowthPath` (ADR 0114). */
export interface WovenPath {
  readonly key: string;
  readonly title: string;
  readonly deed: string;
  readonly skill: string;
  readonly effect: string;
  readonly gift: string;
  readonly echo: string;
  readonly threads: readonly [string, string, string];
  readonly deedAt: Readonly<Record<string, string>>;
  readonly skillAt: Readonly<Record<string, string>>;
}
export interface Woven {
  /** The master's: what the person or the place of the story has to do with the hero. */
  readonly bond: string;
  /** The master's: how the hero comes to be in the first scene. */
  readonly arrival: string;
  readonly beginning: string;
  readonly paths: readonly [WovenPath, WovenPath];
}

/** `making`: with the player; `offered`: handed to the master; `taken`: accepted, being woven in; `seated`. */
export type Stand = 'making' | 'offered' | 'taken' | 'seated';

export interface HeroRecord {
  readonly id: string;
  /** The library's book, and the group of players that plays it (`<book>` or `<book>.<n>`). */
  readonly book: string;
  readonly table: string;
  readonly code: string;
  /** SHA-256 of the pen: what the player's phone writes with. */
  readonly pen: string;
  readonly made: number;
  readonly changed: number;
  readonly stand: Stand;
  readonly who: Who | null;
  /** The numbers of the portraits painted so far, the last one last. */
  readonly portraits: readonly number[];
  readonly chosen: number | null;
  readonly story: Story | null;
  readonly figure: boolean;
  readonly woven: Woven | null;
  /** What the figure and the paths were made of (`sourceOf`): of anything else they are no longer true. */
  readonly from: Readonly<Partial<Record<JobKind, string>>>;
  readonly tries: Readonly<Record<JobKind, number>>;
  readonly jobs: Readonly<Partial<Record<JobKind, Job>>>;
  /** The master's word when the hero was handed back. */
  readonly word: string;
  /** The code of the hero's sheet, once the hero sits at the table. */
  readonly seat: string;
}

/** So many times each thing may be made for one hero. */
export const TRIES: Readonly<Record<JobKind, number>> = {
  portrait: 4,
  story: 4,
  figure: 3,
  paths: 3,
};
export const NO_TRIES: HeroRecord['tries'] = { portrait: 0, story: 0, figure: 0, paths: 0 };
