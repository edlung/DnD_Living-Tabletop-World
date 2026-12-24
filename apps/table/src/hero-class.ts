import { BUILDS, CLASS, gearOf, sheetWith, type Build, type BuildChoice } from './builds/builds.ts';
import type { Campaign, Hero, Picture, Sheet } from './data.ts';
import { store } from './html.ts';

/**
 * A class chosen at the table (offline Stage 1680, ADR 0107): the DM gives a hero of the book any
 * of the twelve classes on the hero's page. The book's builds came with the pack; the same builds
 * live in the client (`builds/`), so the device lays the chosen one over the pack's sheet — the
 * class, its hit points and armour, skills, weapons and, where the book has magic, its spells.
 * The choice is kept on the DM's device with the table's state and reaches a player's phone in the
 * hero's QR code. Taking it off gives the book's own hero back.
 */
export const CLASS_ORDER: readonly Build['classId'][] = [
  'fighter',
  'barbarian',
  'paladin',
  'ranger',
  'monk',
  'rogue',
  'bard',
  'cleric',
  'druid',
  'wizard',
  'sorcerer',
  'warlock',
];

const keyOf = (campaign: string, hero: string) => `heroclass:${campaign}:${hero}`;

/** The build the table chose for the hero, or null for the book's own. */
export function chosenBuild(campaign: string, hero: string): string | null {
  const kept = store.get<string | null>(keyOf(campaign, hero), null);
  return typeof kept === 'string' && BUILDS[kept] ? kept : null;
}

export function chooseBuild(campaign: string, hero: string, build: string | null): void {
  store.set(keyOf(campaign, hero), build && BUILDS[build] ? build : null);
}

/** The build of a class the hero's description calls for most; the class's first among equals. */
export function buildFor(classId: Build['classId'], description: string): string {
  const ids = Object.keys(BUILDS).filter((id) => BUILDS[id]?.classId === classId);
  const said = description.toLowerCase();
  const score = (id: string) => (BUILDS[id]?.signs ?? []).filter((s) => said.includes(s)).length;
  return [...ids].sort((x, y) => score(y) - score(x))[0] ?? ids[0] ?? '';
}

/** Whether a book's heroes cast anything: a world without magic gives a new class no spells. */
export const hasMagic = (campaign: Pick<Campaign, 'heroes' | 'magic'>): boolean =>
  campaign.magic ?? campaign.heroes.some((hero) => hero.spells.length > 0);

/** The pictures a book already has for a weapon, a spell or a thing, by its id or its name. */
export function artOf(
  campaign: Pick<Campaign, 'heroes'>,
  pick: (hero: Hero) => readonly {
    readonly id?: string;
    readonly name?: string;
    readonly art?: Picture | null;
    readonly img?: Picture | null;
  }[],
  key: string,
): Picture | null {
  for (const hero of campaign.heroes)
    for (const thing of pick(hero))
      if (thing.id === key || thing.name === key) return thing.art ?? thing.img ?? null;
  return null;
}

/**
 * The choice as the pack makes it (`convert`): a shield where the hero is drawn with one, none in
 * a book without arms unless drawn; in such a book the hero keeps what it carried.
 */
function choiceFor(hero: Hero, build: string, plain: boolean): BuildChoice {
  const made = BUILDS[build];
  const classId = made?.classId ?? 'fighter';
  const shown = /щит/i.test(hero.description);
  const has = made?.shield ?? false;
  return {
    build,
    ...(shown && !has && CLASS[classId].shields
      ? { shield: true }
      : plain && has && !shown
        ? { shield: false }
        : {}),
    ...(plain ? { weapons: [...(CLASS[classId].weapons ?? hero.weapons.map((w) => w.id))] } : {}),
  };
}

/** A thing's words without the armour class the pack added to them (`book.ts` `withGear`). */
export const unworn = (text: string): string =>
  text
    .replace(/\s*[^.]*: КД \d+[^.]*\./g, '')
    .replace(/\s*КД \+\d+, пока щит в руке\./g, '')
    .trim();

/** The hero with `build` laid over the pack's sheet; the book's own hero when it is its class. */
export function withClass(
  campaign: Pick<Campaign, 'heroes'>,
  hero: Hero,
  build: string,
  magic = hasMagic(campaign),
): Hero {
  const made = BUILDS[build];
  const from = hero.sheet.classes[0]?.classId;
  if (!made || !from || made.classId === from) return hero;
  const plain = hero.sheet.plain === true;
  const choice = choiceFor(hero, build, plain);
  // The speed the hero's own class added (a Monk's) is not the new class's.
  const own = CLASS[from as Build['classId']] as (typeof CLASS)[Build['classId']] | undefined;
  const base = { ...hero.sheet, speedFt: hero.sheet.speedFt - (own?.speed ?? 0) };
  const sheet = sheetWith(
    base as unknown as Parameters<typeof sheetWith>[0],
    choice,
    plain,
    magic,
  ) as unknown as Sheet;
  const weapons = (choice.weapons ?? made.weapons).map((id) => ({
    id,
    art: artOf(campaign, (h) => h.weapons, id),
  }));
  const spells = sheet.spellcasting
    .flatMap((block) => block.spells)
    .map((id) => ({ id, art: artOf(campaign, (h) => h.spells, id) }));
  // The pack's armour and shield go (a thing of their own, or words added to the hero's jacket),
  // and the new build's come in their place.
  const gear = gearOf(choice, plain).map((thing) => ({
    key: `${hero.key}-${thing.key}`,
    name: thing.name,
    description: thing.description,
    img: artOf(campaign, (h) => h.items, thing.name),
  }));
  const items = [
    ...gear,
    ...hero.items
      .filter((item) => !/-gear-(armor|shield)$/.test(item.key))
      .map((item) => ({ ...item, description: unworn(item.description) })),
  ];
  return { ...hero, sheet, weapons, spells, items, bookClass: hero.bookClass ?? from };
}

/**
 * The class this device has for the hero: the DM's own choice where the DM chose (null for the
 * book's own class), else what the book last told this phone, else undefined.
 */
export function classOnDevice(
  campaign: string,
  hero: string,
): { readonly build: string | null; readonly magic?: boolean } | undefined {
  const kept = store.get<unknown>(keyOf(campaign, hero), undefined);
  if (kept === null) return { build: null };
  if (typeof kept === 'string' && BUILDS[kept]) return { build: kept };
  return heardClass(campaign, hero);
}

/** The hero as this table has it: the class the DM chose or told, or the book's own. */
export function classed(campaign: Campaign, hero: Hero, magic = hasMagic(campaign)): Hero {
  const found = classOnDevice(campaign.id, hero.key);
  return found?.build ? withClass(campaign, hero, found.build, found.magic ?? magic) : hero;
}

/**
 * The choice in a hero's link (`.<level>.<name>.<group>.<build>`): the build's id, and `_n` after
 * it when the book has no magic, so a phone without the book knows to give no spells.
 */
export const buildToLink = (build: string, magic: boolean): string =>
  `${build}${magic ? '' : '_n'}`;

export function buildFromLink(text: string | undefined): { build: string; magic: boolean } | null {
  const found = /^([a-z]+-[a-z-]+?)(_n)?$/.exec(text ?? '');
  if (!found?.[1] || !BUILDS[found[1]]) return null;
  return { build: found[1], magic: !found[2] };
}

/**
 * The book's word of a hero's class to its card (offline Stage 1730, ADR 0107): the build, or null
 * for the book's own, and whether the book has magic. A word of another shape is not taken.
 */
export function readClassWord(
  body: Readonly<Record<string, unknown>>,
): { readonly build: string | null; readonly magic: boolean } | null {
  const { build, magic } = body;
  if (typeof magic !== 'boolean') return null;
  if (build === null) return { build: null, magic };
  return typeof build === 'string' && BUILDS[build] ? { build, magic } : null;
}

const heardKey = (campaign: string, hero: string) => `heardclass:${campaign}:${hero}`;

/**
 * The class the book last told this phone: a build, null for the book's own, or undefined when the
 * book never told one — then the hero's link decides.
 */
export function heardClass(
  campaign: string,
  hero: string,
): { readonly build: string | null; readonly magic: boolean } | undefined {
  const kept = store.get<unknown>(heardKey(campaign, hero), undefined);
  return kept && typeof kept === 'object'
    ? (readClassWord(kept as Record<string, unknown>) ?? undefined)
    : undefined;
}

/** Keeps the book's word on this phone. */
export function hearClass(
  campaign: string,
  hero: string,
  word: { readonly build: string | null; readonly magic: boolean },
): void {
  store.set(heardKey(campaign, hero), word);
}
