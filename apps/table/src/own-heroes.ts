import { BUILDS, CLASS, gearOf, sheetWith, type BuildChoice } from './builds/builds.ts';
import type { Campaign, Hero, Sheet } from './data.ts';
import { copyKey, copyOf } from './dm/hero-health.ts';
import { drawnFace, faceRef, type FaceRef } from './faces.ts';
import { bookOf } from './groups.ts';
import { artOf, hasMagic } from './hero-class.ts';
import { cleanName } from './hero-names.ts';
import { store } from './html.ts';
import { attacksAt } from './levels.ts';
import { level } from './sheet.ts';
import { studioId, studioSheet } from './studio/sheets.ts';

/**
 * The heroes a table has of its own (ADR 0122): somebody the book does not know, or a hero who came
 * from another story. What is kept is who they are — a name, a build, a face; the sheet is made by
 * the book they are played in. What they carry, what stays with them from before and their player's
 * words about them live in the hero's copy (`herocopy:`), as with every other hero.
 */
export interface OwnHero {
  readonly key: string;
  readonly name: string;
  /** One of `builds/builds.ts`. */
  readonly build: string;
  /** A shield the build has not, or lacks one it has: the picture decides. */
  readonly shield?: boolean;
  readonly face: FaceRef;
  readonly came?: Came;
  /** What the hero's own story is about (`growth/tales.ts`); none: the next in turn. */
  readonly tale?: string;
}
/** The story a hero was in before this one. */
export interface Came {
  readonly campaign: string;
  readonly title: string;
  readonly hero: string;
  readonly evenings: number;
}
/** So many sit at one table at most, whatever the book is written for. */
export const MOST_AT_TABLE = 8;

const KEY = /^own-[1-9]\d{0,2}$/;
export const isOwn = (key: string): boolean => KEY.test(key);
const storeKey = (campaign: string): string => `ownheroes:${campaign}`;

interface Kept {
  /** The number of the next one: a key is never used twice, a phone may still hold the last one. */
  readonly next: number;
  readonly list: readonly OwnHero[];
  /** The last one let go, with what the book kept of them: a table may regret it. */
  readonly gone?: { readonly hero: OwnHero; readonly copy: unknown };
}

function came(value: unknown): Came | null {
  if (typeof value !== 'object' || value === null) return null;
  const { campaign, title, hero, evenings } = value as Record<string, unknown>;
  return typeof campaign === 'string' && typeof title === 'string' && typeof hero === 'string'
    ? {
        campaign: campaign.slice(0, 80),
        title: title.slice(0, 200),
        hero: hero.slice(0, 64),
        evenings: Number.isInteger(evenings) ? Math.max(0, Number(evenings)) : 0,
      }
    : null;
}

/** A hero read anew: from a state file, an address or the book's word; null for anything else. */
export function readOwn(value: unknown): OwnHero | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const face = faceRef(v['face']);
  const name = typeof v['name'] === 'string' ? cleanName(v['name']) : '';
  const { key, build, shield, tale } = v;
  if (typeof key !== 'string' || !isOwn(key) || !face || !name) return null;
  if (typeof build !== 'string' || !BUILDS[build]) return null;
  const from = came(v['came']);
  return {
    ...{ key, name, build, face },
    ...(typeof shield === 'boolean' ? { shield } : {}),
    ...(from ? { came: from } : {}),
    ...(typeof tale === 'string' && /^[a-z-]{1,24}$/.test(tale) ? { tale } : {}),
  };
}

function kept(campaign: string): Kept {
  const value = store.get<Partial<Kept> | null>(storeKey(campaign), null);
  const list = (Array.isArray(value?.list) ? value.list : []).flatMap((x) => readOwn(x) ?? []);
  const last = Math.max(0, ...list.map((x) => Number(x.key.slice(4))));
  const gone = readOwn(value?.gone?.hero);
  return {
    next: Math.max(last + 1, Number(value?.next) || 1),
    list,
    ...(gone ? { gone: { hero: gone, copy: value?.gone?.copy ?? null } } : {}),
  };
}

export const ownHeroes = (campaign: string): readonly OwnHero[] => kept(campaign).list;

/** Writes a hero into the table's list, a new one under the next key; answers the key. */
export function keepOwnHero(
  campaign: string,
  hero: Omit<OwnHero, 'key'> & { key?: string },
): string {
  const { next, list, gone } = kept(campaign);
  const known = hero.key !== undefined && list.some((x) => x.key === hero.key);
  const key = known && hero.key ? hero.key : `own-${String(next)}`;
  const made = { ...hero, key };
  store.set(storeKey(campaign), {
    next: known ? next : next + 1,
    list: known ? list.map((x) => (x.key === key ? made : x)) : [...list, made],
    ...(gone ? { gone } : {}),
  } satisfies Kept);
  return key;
}

/**
 * The list as it stands, to be put back when a hero could not sit down after all: nobody was told of them, so
 * they leave no trace, and whoever was let go last can still be brought back.
 */
export function ownListBefore(campaign: string): () => void {
  const before = store.get<unknown>(storeKey(campaign), null);
  return () => {
    for (const { key } of ownHeroes(campaign))
      if (!JSON.stringify(before ?? '').includes(`"${key}"`)) store.drop(copyKey(campaign, key));
    if (before === null) store.drop(storeKey(campaign));
    else store.set(storeKey(campaign), before);
  };
}

/** Takes a hero off this table, with what the book kept of them. */
export function dropOwnHero(campaign: string, key: string): void {
  const { next, list } = kept(campaign);
  const hero = list.find((x) => x.key === key);
  if (!hero) return;
  store.set(storeKey(campaign), {
    ...{ next, list: list.filter((x) => x.key !== key) },
    gone: { hero, copy: store.get<unknown>(copyKey(campaign, key), null) },
  } satisfies Kept);
  for (const part of [`heroname:${campaign}:${key}`, copyKey(campaign, key)]) store.drop(part);
}

/** Things nobody would call arms: all that the heroes of some books carry. */
const PEACEFUL = new Set(['quarterstaff', 'unarmed', 'mace', 'dagger']);

/** The one let go last, while nobody was let go after them. */
export const goneOwn = (campaign: string): OwnHero | null => kept(campaign).gone?.hero ?? null;
/** Takes them back under their own key, with what they had: their phone knows them still. */
export function takeBackOwn(campaign: string): OwnHero | null {
  const { next, list, gone } = kept(campaign);
  if (!gone) return null;
  store.set(storeKey(campaign), { next, list: [...list, gone.hero] } satisfies Kept);
  if (gone.copy) store.set(copyKey(campaign, gone.hero.key), gone.copy);
  return gone.hero;
}
/** Whether this table ever had a hero of its own: its phones are told even when the last one left. */
export const everOwn = (campaign: string): boolean => kept(campaign).next > 1;

/** What a book gives whoever is made by its rules. */
export interface World {
  readonly level: number;
  /** A book without arms: a class's things go by plain names. */
  readonly plain: boolean;
  readonly magic: boolean;
  /** Somebody in the book bears real arms: a build has its own. */
  readonly armed: boolean;
}
export function worldOf(campaign: Pick<Campaign, 'heroes' | 'magic'>): World {
  const written = campaign.heroes.filter((hero) => !hero.own);
  const [first] = written;
  return {
    level: first ? (first.baseLevel ?? level(first.sheet)) : 3,
    plain: written.some((hero) => hero.sheet.plain === true),
    magic: hasMagic(campaign),
    armed: written.some((hero) => hero.weapons.some((w) => !PEACEFUL.has(w.id))),
  };
}

const NONE = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const BLANK: Sheet = {
  classes: [],
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  hitPoints: { max: 1, current: 1 },
  ...{ armorClass: 10, speedFt: 30, attacksPerAction: 1, savingThrows: [] },
  skills: { proficient: [], expertise: [] },
  spellSlots: { max: NONE },
  spellcasting: [],
};

/** The weapons of a build; where nobody bears arms, what the book's heroes of the class have. */
function armsOf(campaign: Pick<Campaign, 'heroes'>, build: string, world: World): string[] {
  const made = BUILDS[build];
  if (!made) return [];
  if (!world.plain || world.armed) return [...made.weapons];
  const alike = campaign.heroes.find(
    (hero) => !hero.own && hero.sheet.classes[0]?.classId === made.classId,
  );
  return alike?.weapons.map((w) => w.id) ?? [...(CLASS[made.classId].weapons ?? ['quarterstaff'])];
}

/** The hero as the book plays them, at its first level. */
export function ownAsHero(
  campaign: Pick<Campaign, 'id' | 'heroes' | 'magic'> & Partial<Pick<Campaign, 'people'>>,
  own: OwnHero,
  world: World = worldOf(campaign),
): Hero {
  const classId = BUILDS[own.build]?.classId ?? 'fighter';
  const weapons = armsOf(campaign, own.build, world);
  const choice: BuildChoice = {
    ...{ build: own.build, weapons },
    ...(own.shield === undefined ? {} : { shield: own.shield }),
  };
  const blank = {
    ...BLANK,
    classes: [{ classId: '', level: world.level }],
    attacksPerAction: attacksAt(classId, world.level),
  };
  const sheet = sheetWith(
    blank as unknown as Parameters<typeof sheetWith>[0],
    choice,
    world.plain,
    world.magic,
  ) as unknown as Sheet;
  const id = studioId(own.face);
  const painted = id ? studioSheet(id) : null;
  const here = own.face.book === bookOf(campaign.id);
  const drawn = here
    ? [...campaign.heroes, ...(campaign.people ?? [])].find((x) => x.key === own.face.hero)
    : drawnFace(own.face);
  return {
    ...{ key: own.key, name: own.name, sheet },
    description: copyOf(campaign.id, own.key)?.state.about ?? painted?.about ?? '',
    img: drawn?.img ?? null,
    mini: drawn?.mini ?? null,
    weapons: weapons.map((id) => ({ id, art: artOf(campaign, (hero) => hero.weapons, id) })),
    spells: sheet.spellcasting
      .flatMap((block) => block.spells)
      .map((id) => ({ id, art: artOf(campaign, (hero) => hero.spells, id) })),
    items: gearOf(choice, world.plain).map((thing) => ({
      key: `${own.key}-${thing.key}`,
      name: thing.name,
      description: thing.description,
      img: artOf(campaign, (hero) => hero.items, thing.name),
    })),
    own,
  };
}

/** The build a hero of a book is made by: its class with these abilities and skills is one only. */
export function buildOf(hero: Pick<Hero, 'sheet' | 'own' | 'bare'>): string | null {
  const { classes, abilities, skills } = hero.bare ?? hero.sheet;
  const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);
  const found = Object.entries(BUILDS).find(
    ([, build]) =>
      build.classId === classes[0]?.classId &&
      (Object.keys(build.abilities) as (keyof typeof abilities)[]).every(
        (a) => build.abilities[a] === abilities[a],
      ) &&
      same(build.skills, skills.proficient),
  );
  return found?.[0] ?? null;
}

/** How many levels above its own the table plays the book; the master's lowering takes it back. */
const liftKey = (campaign: string): string => `lift:${campaign}`;
export const liftKept = (campaign: string): number =>
  Math.max(0, Math.min(17, Math.round(Number(store.get<unknown>(liftKey(campaign), 0)) || 0)));
export function setLift(campaign: string, by: number): void {
  if (by > 0) store.set(liftKey(campaign), by);
  else store.drop(liftKey(campaign));
}
