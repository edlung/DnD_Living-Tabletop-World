import { groupName, groupOpen } from './groups.ts';
import type { Growth } from './growth/types.ts';
import type { OwnHero } from './own-heroes.ts';
import type { FeatId } from './rises.ts';
import type { ShelfEntry } from './packs/shelf.ts';
import { wornBy } from './story/worn.ts';

/**
 * A book as the table reads it: a pack's `book.json` (made from the repository by
 * `scripts/table-packs/build.ts`, opened by `packs/library.ts`). Every word is the campaign's own
 * (its DM book and its table edition); picture fields hold addresses once the book is open.
 */
export interface Picture {
  readonly src: string;
  readonly thumb?: string;
}

export interface Check {
  readonly line: string;
  readonly roll?: string;
  readonly options?: readonly {
    readonly check: { readonly kind: string; readonly skill?: string; readonly ability?: string };
    readonly dc?: number;
  }[];
}

export interface Page {
  readonly key: string;
  readonly title: string;
  readonly readAloud: string;
  readonly text: string;
  readonly minutes?: number;
  readonly choices?: readonly string[];
  readonly check?: Check | null;
  readonly failForward?: string;
  readonly people?: readonly { readonly person: string; readonly words: readonly string[] }[];
  readonly place: string;
  readonly encounters?: readonly string[];
  /** The scene as a script, step by step (owner 2026-12-06); without it the book shows `text`. */
  readonly steps?: readonly Step[];
}

/**
 * One step of a scene's script (owner 2026-12-06, ADR 0110): what the DM does next, in order —
 * a person comes in (how they look, read aloud; how they speak; their first line), a talk with
 * what they answer, a find, a roll, a direction, and how the scene ends.
 */
export interface Step {
  readonly kind: 'do' | 'enter' | 'talk' | 'clue' | 'roll' | 'end';
  /** Played only when the table goes there («если…»); the others are the scene's spine. */
  readonly optional?: boolean;
  readonly when?: string;
  readonly text?: string;
  readonly person?: string;
  readonly name?: string;
  readonly look?: string;
  readonly voice?: string;
  readonly line?: string;
  readonly topics?: readonly { readonly ask: string; readonly say: string }[];
  readonly keep?: string;
  readonly clue?: string;
  readonly handout?: string;
  readonly bridge?: string;
  /** What is tried in this step itself, when the scene has no check of its own (ADR 0124). */
  readonly ways?: Check['options'];
  /** What comes of it, told apart: the page says the one that came. */
  readonly won?: string;
  readonly lost?: string;
  /** The fight this step is. */
  readonly fight?: string;
}

export interface Chapter {
  readonly key: string;
  readonly number: number;
  readonly title: string;
  readonly place: string;
  readonly goal: string;
  readonly readAloud: string;
  readonly dmNote: string;
  readonly people: readonly string[];
  readonly clues: readonly string[];
  readonly handouts: readonly string[];
  readonly encounters: readonly string[];
  readonly spotlight?: readonly string[];
  readonly ending?: string;
  /** The opening's script after its read-aloud (ADR 0110); with it the ending is read aloud. */
  readonly steps?: readonly Step[];
  readonly freeOrder?: string;
  readonly consequences?: readonly {
    readonly if: string;
    readonly then: string;
    readonly group?: string;
  }[];
  readonly guide?: readonly { readonly title: string; readonly text: string }[];
  readonly detour?: { readonly choice: string; readonly result: string } | null;
  /**
   * What some books say of an evening and the book shows since offline Stage 1520: its length in
   * the book's words, the level the book leads it at, a puzzle with hints, what the table gains,
   * when a rest fits.
   */
  readonly duration?: string;
  readonly level?: number;
  readonly puzzle?: {
    readonly prompt: string;
    readonly solution?: string;
    readonly hints?: readonly string[];
  } | null;
  readonly reward?: readonly string[];
  readonly rest?: string;
  readonly pages: readonly Page[];
}

/** A step the book names after a turn of the story: what the table does next, and where. */
export interface RouteStep {
  readonly location?: string;
  readonly choice: string;
}

/**
 * The turns a book wrote beside its main road (offline Stage 1520): the decision the story leads
 * to, what follows a refusal, a table that put the clues together early, a fight lost.
 */
export interface Routes {
  readonly decision?: string;
  readonly refusal?: {
    readonly choice: string;
    readonly ending: string;
    readonly followup?: RouteStep;
  };
  readonly discovery?: {
    readonly choice: string;
    readonly clues?: readonly string[];
    readonly inference?: string;
    readonly ending: string;
    readonly chapter?: number;
    readonly followup?: RouteStep;
  };
  readonly defeat?: {
    readonly cost: string;
    readonly ending: string;
    readonly chapter?: number;
    readonly encounter?: string;
    readonly followup?: RouteStep;
  };
}

export interface Person {
  readonly key: string;
  readonly name: string;
  readonly look?: string;
  readonly public?: string;
  readonly want?: string;
  readonly voice?: string;
  readonly knows?: readonly string[];
  readonly boundary?: string;
  readonly secret?: string;
  readonly reveal?: string;
  readonly description?: string;
  readonly img: Picture | null;
  readonly mini: Picture | null;
}

export interface Place {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly img: Picture | null;
}

export interface Item {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly img: Picture | null;
}

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export interface Sheet {
  readonly classes: readonly { readonly classId: string; readonly level: number }[];
  readonly abilities: Readonly<Record<Ability, number>>;
  readonly hitPoints: { readonly max: number; readonly current: number };
  readonly armorClass: number;
  /** A book without arms (offline Stage 1631): a class's features are named in the book's tone. */
  readonly plain?: boolean;
  readonly speedFt: number;
  /** The feats the hero chose (ADR 0123, `rises.ts`). */
  readonly feats?: readonly FeatId[];
  /** Attacks with one Attack action (a fighter's Extra Attack from level 5). */
  readonly attacksPerAction?: number;
  readonly savingThrows: readonly Ability[];
  readonly skills: {
    readonly proficient: readonly string[];
    readonly expertise: readonly string[];
  };
  readonly spellSlots: { readonly max: readonly number[] };
  readonly spellcasting: readonly {
    readonly ability: Ability;
    readonly spells: readonly string[];
  }[];
}

export interface Hero {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly sheet: Sheet;
  readonly img: Picture | null;
  readonly mini: Picture | null;
  readonly weapons: readonly { readonly id: string; readonly art: Picture | null }[];
  readonly spells: readonly { readonly id: string; readonly art: Picture | null }[];
  readonly items: readonly Item[];
  /** The hero's sheet as a QR code's text (`player/hero-code.ts`), written by the pack's builder. */
  readonly code?: string;
  /** The level the code's sheet is at, when the table plays the hero higher (offline Stage 1310). */
  readonly baseLevel?: number;
  /** The book's own name for the hero when the table gave it another (offline Stage 1490). */
  readonly bookName?: string;
  /** The book's own class for the hero when the table chose another (offline Stage 1680). */
  readonly bookClass?: string;
  /** Written beside the book's editions (offline Stage 1630): for the party a book offers first. */
  readonly gender?: 'm' | 'f';
  /** Not the book's: a hero of the table's own (ADR 0122). */
  readonly own?: OwnHero;
  /** The sheet at its level before what the hero chose was laid over it (`risen.ts`). */
  readonly bare?: Sheet;
}

export interface StatBlock {
  readonly armorClass: number;
  readonly hitPoints: { readonly max: number };
  readonly speedFt: number;
  readonly abilities: Readonly<Record<Ability, number>>;
  readonly initiativeBonus: number;
  /** Saving throw bonuses by ability (every library creature has them; older packs may not). */
  readonly savingThrows?: Readonly<Partial<Record<Ability, number>>>;
  readonly attacksPerAction: number;
  /** What the foe can do besides its attacks (offline Stage 1640): the pack's count gives them. */
  readonly moves?: readonly { readonly id: string; readonly name: string; readonly text: string }[];
  readonly attacks: readonly {
    readonly name: string;
    readonly bonus: number;
    readonly kind?: string;
    readonly reachFt?: number;
    readonly normalRangeFt?: number;
    readonly longRangeFt?: number;
    readonly damage: {
      readonly count: number;
      readonly sides: number;
      readonly bonus: number;
      readonly type: string;
    };
  }[];
}

export interface Foe {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly statBlock: StatBlock;
  readonly token: Picture | null;
}

export interface Encounter {
  readonly key: string;
  readonly title: string;
  readonly location: string;
  readonly trigger: string;
  readonly battlefield: {
    readonly width: number;
    readonly height: number;
    readonly difficult?: readonly { readonly x: number; readonly y: number }[];
    readonly cover?: readonly { readonly x: number; readonly y: number; readonly level: string }[];
  };
  readonly combatants: readonly {
    readonly entity: string;
    readonly side: 'party' | 'hostile' | 'neutral';
    readonly position: { readonly x: number; readonly y: number };
  }[];
  readonly map: (Picture & { readonly grid: readonly [number, number] }) | null;
  readonly foes: Readonly<Record<string, Foe>>;
  /** What the pack counted the fight to be for its party (offline Stage 1640). */
  readonly gauge?: {
    readonly kind: 'ordinary' | 'final';
    readonly level: number;
    readonly heroes: number;
    readonly rounds: number;
    /** The share of the party's hit points it costs, in percent. */
    readonly loss: number;
    /** Counted again on the device for the table's own heroes (offline Stage 1760). */
    readonly recounted?: true;
    /** What a fight of the master's own is meant to be, when its kind does not say it (ADR 0124). */
    readonly aim?: { readonly rounds: number; readonly loss: number };
  };
}

export interface Clue {
  readonly key: string;
  readonly name: string;
  readonly place?: string;
  readonly appearance?: string;
  readonly statement?: string;
  readonly discovery?: string;
  readonly fallback?: string;
  /** What the table sees of it, painted (ADR 0129); a book of the older ones may have none. */
  readonly img?: Picture | null;
}

export interface Handout {
  readonly key: string;
  readonly title: string;
  readonly text: string;
}

export interface Campaign {
  /** Whether the book's own heroes cast spells, before any class the table chose (offline Stage 1680). */
  readonly magic?: boolean;
  readonly id: string;
  readonly title: string;
  readonly accent: string;
  readonly lettering: string;
  readonly brief: Readonly<Record<string, unknown>> & {
    readonly intent?: string;
    readonly setting?: string;
    readonly tone?: string;
    readonly duration?: string;
    readonly include?: readonly string[];
    readonly exclude?: readonly string[];
  };
  readonly world: { readonly worldName?: string; readonly opening?: string };
  /** The age the campaign is written for, as «12+» (offline Stage 1450); older packs have none. */
  readonly audience?: string;
  /** Whom the book suits (ADR 0128), read by `fitOf`; older packs and own stories have none. */
  readonly fit?: unknown;
  /**
   * The book rolls no death saving throws (its file's `rules.deathSaves: false`, playtest
   * 2026-12-09): a hero at 0 hit points lies unconscious and rises with 1 after the fight; healing
   * lifts at once. The card, the DM's fight, both rule pages and the printed sheet follow it.
   */
  readonly noDeathSaves?: boolean;
  /**
   * The book can be played by one player (its file's `rules.solo: true`, ADR 0115): its party of two
   * is the player's hero and a companion the DM leads, its party of one the hero alone.
   */
  readonly solo?: boolean;
  /**
   * A story the master wrote (ADR 0124, `story/`): the campaign whose binding it wears, and the one its
   * heroes come from. Its fights are always counted at the table.
   */
  readonly mine?: { readonly wears: string; readonly from: string };
  readonly materials: Readonly<Record<string, string>>;
  /** The controls painted for this book (`dice-d20`, `skill-stealth` …), by path or address. */
  readonly ui: Readonly<Record<string, string>>;
  readonly cover: Picture | null;
  readonly worldMap:
    (Picture & { readonly pins: readonly { place: string; x: number; y: number }[] }) | null;
  readonly places: Readonly<Record<string, Place>>;
  readonly people: readonly Person[];
  readonly heroes: readonly Hero[];
  readonly items: Readonly<Record<string, Item>>;
  readonly encounters: readonly Encounter[];
  /** Every party size the pack carries, with its heroes and fights (offline Stage 1300). */
  readonly parties?: readonly {
    readonly size: number;
    readonly party: readonly string[];
    readonly encounters: readonly Encounter[];
  }[];
  readonly defaultSize?: number;
  /** Every hero of the book, when `heroes` is the party at the table (`party.ts` `atTable`). */
  readonly roster?: readonly Hero[];
  /** Each hero's two paths and the word every two can give each other (ADR 0114). */
  readonly growth?: Growth | null;
  readonly chapters: readonly Chapter[];
  readonly routes?: Routes | null;
  readonly clues: readonly Clue[];
  readonly handouts: readonly Handout[];
  readonly pocket?: {
    readonly rumours?: readonly { text: string; truth: string; note?: string }[];
    readonly places?: readonly { name: string; text: string }[];
    readonly people?: readonly { name: string; look?: string; line?: string; knows?: string }[];
  };
}

/** A person of the book or a hero of the party, by key. */
export function anyone(campaign: Campaign, key: string): Person | Hero | undefined {
  return campaign.people.find((p) => p.key === key) ?? campaign.heroes.find((p) => p.key === key);
}

/** A thing the table can be shown: one the book lists among its things, or a find of a scene. */
export function thingOf(
  campaign: Campaign,
  key: string,
): { readonly name: string; readonly src: string | null; readonly find: boolean } | undefined {
  const item = campaign.items[key];
  const clue = item ? undefined : campaign.clues.find((x) => x.key === key);
  const thing = item ?? clue;
  return thing && { name: thing.name, src: thing.img?.src ?? null, find: clue !== undefined };
}

export const placeName = (campaign: Campaign, key: string): string =>
  campaign.places[key]?.name ?? key;

/**
 * The group of players a DM's book is open for, in words, once the book has more than one
 * (offline Stage 1600); '' otherwise.
 */
export function groupWords(campaign: Campaign): string {
  const group = groupOpen(campaign.id);
  return group ? groupName(group) : '';
}

/** `r, g, b` of a hex colour (`#dfc5aa`, `#fc9`); null for anything else. */
export function accentTwin(colour: string): string | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim())?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
  return [0, 2, 4].map((at) => String(parseInt(full.slice(at, at + 2), 16))).join(', ');
}

/** Applies the campaign's binding: accent, materials and lettering, as CSS custom properties. */
export function dress(element: HTMLElement, book: Campaign | ShelfEntry): void {
  const m = book.materials;
  // Absolute: a relative url() inside a custom property resolves against the stylesheet using it.
  const url = (name: string) =>
    m[name] ? `url("${new URL(m[name], document.baseURI).href}")` : 'none';
  // A group of the book (offline Stage 1600) wears the book's own binding.
  element.dataset['campaign'] = wornBy(book.id);
  element.dataset['lettering'] = book.lettering;
  element.style.setProperty('--accent', book.accent);
  // Its twin of three numbers, for browsers without `color-mix()` (offline Stage 1620).
  const twin = accentTwin(book.accent);
  if (twin) element.style.setProperty('--accent-rgb', twin);
  else element.style.removeProperty('--accent-rgb');
  element.style.setProperty('--leather', url('cover'));
  element.style.setProperty('--paper', url('paper'));
  element.style.setProperty('--tray', url('tray'));
  element.style.setProperty('--ribbon', url('ribbon'));
  element.style.setProperty('--ornament', url('ornament'));
}
