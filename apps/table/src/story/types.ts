import type { Campaign, Encounter, Foe, Hero, Person, Place } from '../data.ts';
import type { Strength } from '../fight/balance.ts';

/**
 * A story of the master's own (ADR 0124): what the master wrote, kept on the master's device
 * (`story/keep.ts`). It is not a pack. Whatever it takes from the library (a place, a person, a creature,
 * a field, the heroes, the binding) is copied into it when it is taken, with the address of its
 * picture, so it opens without any other book; `story/bind.ts` makes of it the same `Campaign` a
 * pack is, and every screen reads it as one.
 */
export type LineKind = 'do' | 'say' | 'roll' | 'find' | 'letter' | 'fight';

/** What is tried, and how hard it is. */
export interface Trial {
  readonly kind: 'skill' | 'ability' | 'save';
  /** A skill or an ability by its id. */
  readonly of: string;
  readonly dc: number;
}

/** A board of the library: its painting, and where the sides stood on it. */
export interface Field {
  readonly name: string;
  readonly map: NonNullable<Encounter['map']>;
  readonly battlefield: Encounter['battlefield'];
  readonly party: readonly (readonly [number, number])[];
  readonly foes: readonly (readonly [number, number])[];
}
export interface Band extends Foe {
  readonly count: number;
}
export interface War {
  readonly field: Field | null;
  readonly foes: readonly Band[];
  readonly strength: Strength;
}

/** One thing that happens in a scene, in its order. */
export interface Line {
  readonly key: string;
  readonly kind: LineKind;
  /** do: what happens; say: the words said; roll: what is tried; find: how it looks; letter: its text;
   *  fight: how it begins. */
  readonly text: string;
  /** say: what the master keeps in mind; roll: when it comes out; find: what it means. */
  readonly more?: string;
  /** roll: when it does not. */
  readonly other?: string;
  /** The name of a find, a letter, a fight. */
  readonly name?: string;
  readonly person?: string;
  readonly trial?: Trial;
  readonly war?: War;
}

export interface Scene {
  readonly key: string;
  readonly title: string;
  /** A place of this story by its key; '' while none was chosen. */
  readonly place: string;
  readonly aloud: string;
  readonly lines: readonly Line[];
  /** What the scene ends with and where it leads. */
  readonly end: string;
}

export interface Night {
  readonly key: string;
  readonly title: string;
  readonly place: string;
  readonly aloud: string;
  readonly goal: string;
  readonly note: string;
  readonly end: string;
  readonly scenes: readonly Scene[];
}

/** The binding: a library campaign's, with everything that is its own. */
export interface Binding extends Pick<
  Campaign,
  'accent' | 'lettering' | 'materials' | 'ui' | 'cover'
> {
  /** The campaign it is taken from. */
  readonly book: string;
  readonly genre: string;
  readonly audience: string;
}

/** A line taken out: the scene it was in, and the line it stood behind. */
export interface GoneLine {
  readonly in: string;
  readonly after: string;
  readonly line: Line;
}
/** Something taken out of the story, with all that is needed to lay it back (`story/gone.ts`). */
export interface Gone {
  readonly what: 'line' | 'scene' | 'night' | 'person' | 'place';
  readonly key: string;
  readonly name: string;
  /** The evening a scene was of, and what it stood behind. */
  readonly in?: string;
  readonly after?: string;
  readonly scene?: Scene;
  readonly night?: Night;
  readonly person?: Person;
  readonly place?: Place;
  /** The lines that went with it: itself, or what a person said. */
  readonly lines?: readonly GoneLine[];
  /** The evenings and scenes that were in a place. */
  readonly held?: readonly string[];
}

export interface OwnBook {
  readonly v: 1;
  readonly id: string;
  readonly title: string;
  readonly pitch: string;
  readonly binding: Binding;
  /** The heroes who can go: those of one campaign, as it wrote them. */
  readonly company: {
    readonly book: string;
    readonly heroes: readonly Hero[];
    readonly gentle: boolean;
  };
  readonly places: readonly Place[];
  readonly people: readonly Person[];
  readonly nights: readonly Night[];
  /** «Убранное»: the last things taken out, the newest first. */
  readonly gone?: readonly Gone[];
  /** The number of the next thing written: a key is never used twice. */
  readonly next: number;
  readonly made: number;
  readonly changed: number;
}

export const STORY_ID = /^mine-[a-z0-9]{4,20}$/;
/** Whether a book is a master's own, by its id (a group's name too). */
export const isStoryId = (id: string): boolean => STORY_ID.test(id.replace(/\.[1-9]\d?$/, ''));

/** How much is written into one field at most. */
export const LONG = 4000;
export const SHORT = 80;
export const MOST_NIGHTS = 30;
export const MOST_SCENES = 20;
export const MOST_LINES = 30;
/** So many things lie in «Убранное»; the oldest goes for good. */
export const MOST_GONE = 20;
/** Creatures on one side of a board. */
export const MOST_FOES = 8;
