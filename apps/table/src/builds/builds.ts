/**
 * A hero's build (offline Stage 1631, ADR 0102): what makes two heroes of one class different at
 * the table — armour and a shield, weapons, the six abilities, the skills. A book's editions gave
 * every fighter, rogue, cleric and wizard one sheet, with no armour at all (a fighter's armour
 * class was 11). The build is named for each hero beside the editions
 * (`assets/table-editions/heroes.json`) and the pack's sheet is worked out here from it, by the
 * rules as written: armour class from the armour, the shield and Dexterity; hit points from the
 * class's die, the level and Constitution.
 *
 * A book whose heroes carry no arms — editors, cooks, organisers — keeps its weapons and wears the
 * same protection under a plain name: the class is the rules', the look is the book's.
 */
import { draconicHp, slotsAt } from '../levels.ts';
import { BARBARIAN, BARD, DRUID, MONK, PALADIN, RANGER, SORCERER, WARLOCK } from './classes.ts';
import { ARMOR, CLASS, FIRST_FOUR, ORIGIN, SHIELD, type Build } from './table.ts';

export { ARMOR, CLASS, ORIGIN, SHIELD, type Armor, type Build } from './table.ts';

export const BUILDS: Readonly<Record<string, Build>> = {
  ...FIRST_FOUR,
  ...BARBARIAN,
  ...MONK,
  ...PALADIN,
  ...RANGER,
  ...BARD,
  ...DRUID,
  ...SORCERER,
  ...WARLOCK,
};

const mod = (score: number): number => Math.floor((score - 10) / 2);

/** What a hero's entry beside the editions says of the build. */
export interface BuildChoice {
  readonly build: string;
  /** A shield the build has not, or lacks one it has (the hero's picture decides). */
  readonly shield?: boolean;
  /** The weapons the hero keeps in place of the build's (a book without arms). */
  readonly weapons?: readonly string[];
}

export function armorClass(build: Build, shield: boolean): number {
  const armor = build.armor ? ARMOR[build.armor] : undefined;
  const dex = mod(build.abilities.dex);
  const bare = 10 + dex + (build.unarmored ? mod(build.abilities[build.unarmored]) : 0);
  const body = armor ? armor.base + (armor.dex === null ? dex : Math.min(dex, armor.dex)) : bare;
  return body + (shield ? SHIELD.bonus : 0);
}

type Sheet = Record<string, unknown> & {
  classes: { classId: string; level: number }[];
  hitPoints: { max: number; current: number };
  skills: { proficient: string[]; expertise: string[] };
};

/**
 * The edition's sheet with the build laid over it; `plain` marks a book without arms. A build of
 * another class makes the hero that class (offline Stage 1632): its hit die and saving throws,
 * no spells where the class has none, and where it casts — the class's slots at the hero's level
 * and the build's spells, unless the book's own casters have none (`magic`): a world without
 * magic stays without it. A choice the rules do not know leaves the sheet be.
 */
export function sheetWith(
  sheet: Sheet,
  choice: BuildChoice | undefined,
  plain = false,
  magic = true,
): Sheet {
  const build = choice ? BUILDS[choice.build] : undefined;
  const first = sheet.classes[0];
  if (!choice || !build || !first) return sheet;
  const rules = CLASS[build.classId];
  const max =
    rules.die +
    (first.level - 1) * (rules.die / 2 + 1) +
    first.level * mod(build.abilities.con) +
    draconicHp(build.classId, first.level);
  const changed = first.classId !== build.classId;
  const none = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const casts = rules.caster && magic && rules.casting && build.spells?.length;
  return {
    ...sheet,
    ...(changed
      ? {
          classes: [{ ...first, classId: build.classId }, ...sheet.classes.slice(1)],
          savingThrows: [...rules.saves],
          ...(rules.speed ? { speedFt: Number(sheet['speedFt'] ?? 30) + rules.speed } : {}),
          spellSlots: {
            max: casts ? (slotsAt(build.classId, first.level) ?? none) : none,
            expended: none,
          },
          spellcasting: casts
            ? [{ source: build.classId, ability: rules.casting, spells: [...(build.spells ?? [])] }]
            : [],
        }
      : {}),
    abilities: build.abilities,
    hitPoints: { max, current: max },
    armorClass: armorClass(build, choice.shield ?? build.shield),
    skills: { proficient: [...build.skills], expertise: [...(build.expertise ?? [])] },
    weapons: [...(choice.weapons ?? build.weapons)],
    ...(plain ? { plain: true } : {}),
  };
}

export interface Gear {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly art: string;
}

/** The armour and the shield as things the hero has; `plain` in a book without arms. */
export function gearOf(choice: BuildChoice | undefined, plain: boolean): Gear[] {
  const build = choice ? BUILDS[choice.build] : undefined;
  if (!choice || !build) return [];
  const gear: Gear[] = [];
  const armor = build.armor ? ARMOR[build.armor] : undefined;
  if (armor) {
    const dex = armor.dex === 0 ? '' : armor.dex === null ? ' + Ловкость' : ' + Ловкость (до +2)';
    gear.push({
      key: 'gear-armor',
      name: plain ? armor.plain : armor.name,
      description: `${plain ? `Защищает как ${armor.like}` : `${armor.like[0]?.toUpperCase() ?? ''}${armor.like.slice(1)}`}: КД ${String(armor.base)}${dex}.`,
      art: armor.art,
    });
  }
  if (choice.shield ?? build.shield)
    gear.push({
      key: 'gear-shield',
      name: SHIELD.name,
      description: `КД +${String(SHIELD.bonus)}, пока щит в руке.`,
      art: SHIELD.art,
    });
  return gear;
}

const ARMS =
  /меч|клинок|щит|кольчуг|латы|латн|доспех|кирас|наплечник|топор|секир|арбалет|(^|[^а-яё])лук|копь|кинжал|гарпун|булав|шпаг|рапир|сабл/i;

/** Whether a book's heroes carry arms: two of them at least are described with some. */
export const bearsArms = (descriptions: readonly string[]): boolean =>
  descriptions.filter((text) => ARMS.test(text)).length >= 2;

/**
 * Builds for a book's heroes, in the book's order: for each the build of its class its
 * description calls for most, and among heroes of one class no build twice while another is free.
 * A book without arms keeps each hero's weapons, and gives a shield only to one described with it.
 */
export function chooseBuilds(
  heroes: readonly {
    readonly key: string;
    readonly classId: string;
    readonly description: string;
    readonly weapons: readonly string[];
  }[],
): Record<string, BuildChoice> {
  const arms = bearsArms(heroes.map((hero) => hero.description));
  const taken = new Map<string, Set<string>>();
  const chosen = new Map<string, BuildChoice>();
  const idsOf = (classId: string) =>
    Object.keys(BUILDS).filter((id) => BUILDS[id]?.classId === classId);
  const signs = (hero: { description: string }, id: string) =>
    (BUILDS[id]?.signs ?? []).filter((s) => hero.description.toLowerCase().includes(s)).length;
  // Those whose description says most choose first; the others take what is left of the class.
  const order = [...heroes].sort(
    (x, y) =>
      Math.max(0, ...idsOf(y.classId).map((id) => signs(y, id))) -
      Math.max(0, ...idsOf(x.classId).map((id) => signs(x, id))),
  );
  for (const hero of order) {
    const ids = idsOf(hero.classId);
    if (!ids.length) continue;
    const used = taken.get(hero.classId) ?? new Set<string>();
    if (used.size >= ids.length) used.clear();
    const score = (id: string) => signs(hero, id);
    const free = ids.filter((id) => !used.has(id));
    const build = [...free].sort(
      (x, y) => score(y) - score(x) || ids.indexOf(x) - ids.indexOf(y),
    )[0];
    if (!build) continue;
    used.add(build);
    taken.set(hero.classId, used);
    const shown = /щит/i.test(hero.description);
    const has = BUILDS[build]?.shield ?? false;
    chosen.set(hero.key, {
      build,
      // Arms follow the picture: a shield where one is described; in a book without arms only there.
      ...(shown && !has && CLASS[hero.classId as Build['classId']].shields
        ? { shield: true }
        : !arms && has && !shown
          ? { shield: false }
          : {}),
      ...(arms ? {} : { weapons: [...hero.weapons] }),
    });
  }
  // In the book's order.
  return Object.fromEntries(
    heroes.flatMap((hero) => {
      const choice = chosen.get(hero.key);
      return choice ? [[hero.key, choice] as const] : [];
    }),
  );
}

type Listed = {
  readonly key: string;
  readonly classId: string;
  readonly description: string;
  readonly weapons: readonly string[];
};

const buildsOf = (classId: string): string[] =>
  Object.keys(BUILDS).filter((id) => BUILDS[id]?.classId === classId);
const signsIn = (hero: { description: string }, id: string): number =>
  (BUILDS[id]?.signs ?? []).filter((s) => hero.description.toLowerCase().includes(s)).length;
/** How strongly a hero's description calls for one of the builds named. */
const fit = (hero: { description: string }, ids: readonly string[]): number =>
  Math.max(0, ...ids.map((id) => signsIn(hero, id)));

/** The build of a class a hero takes, with the shield and the weapons the book allows. */
function takes(
  heroes: readonly Listed[],
  hero: Listed,
  classId: Build['classId'],
): { key: string; choice: BuildChoice } | null {
  const ids = buildsOf(classId);
  const build = [...ids].sort((x, y) => signsIn(hero, y) - signsIn(hero, x))[0];
  if (!build) return null;
  const arms = bearsArms(heroes.map((h) => h.description));
  const shown = /щит/i.test(hero.description);
  const has = BUILDS[build]?.shield ?? false;
  return {
    key: hero.key,
    choice: {
      build,
      ...(shown && !has && CLASS[classId].shields
        ? { shield: true }
        : !arms && has && !shown
          ? { shield: false }
          : {}),
      ...(arms ? {} : { weapons: [...(CLASS[classId].weapons ?? hero.weapons)] }),
    },
  };
}

/**
 * The hero of a book who takes a new class (offline Stage 1632 on): one of the class it is taken
 * from, when the book has two at least and one stays; not a hero of the book's smallest party
 * (`core`), whose four trades a table of three or four keeps; the one whose description calls
 * for the class most, the later in the book's order among equals. Null when the book has none
 * to give.
 */
export function convert(
  heroes: readonly Listed[],
  classId: Build['classId'],
  core: readonly string[],
): { key: string; choice: BuildChoice } | null {
  const origin = ORIGIN[classId];
  const from = heroes.filter((hero) => hero.classId === origin);
  if (!origin || from.length < 2) return null;
  const ids = buildsOf(classId);
  const best = (hero: { description: string }) => fit(hero, ids);
  const able = from.filter((hero) => !core.includes(hero.key));
  const hero = [...able].reverse().sort((x, y) => best(y) - best(x))[0];
  return hero ? takes(heroes, hero, classId) : null;
}

/** How many of a class's trade words (`CLASS.calls`) a hero's description holds. */
const calledBy = (hero: { description: string }, classId: Build['classId']): number =>
  (CLASS[classId].calls ?? []).filter((word) =>
    new RegExp(`(?<![а-яё])${word}`, 'iu').test(hero.description),
  ).length;

/**
 * The hero a class is called for (owner 2026-12-10, «Добавить широко», for the Bard and the
 * Druid): a hero outside the book's smallest party (`core`) who is spare — of a class taken from
 * another, or of a class the book has another hero of — whose description names a trade of the
 * class (`CLASS.calls`) at least as strongly as its builds' signs call for its own. Heroes of
 * the classes in `keep` stay as they are. The one called most, the later in the book's order
 * among equals; null when nobody is.
 */
export function callFor(
  heroes: readonly Listed[],
  classId: Build['classId'],
  core: readonly string[],
  keep: readonly string[] = [],
): { key: string; choice: BuildChoice } | null {
  const count = (id: string) => heroes.filter((hero) => hero.classId === id).length;
  const margin = (hero: Listed) => calledBy(hero, classId) - fit(hero, buildsOf(hero.classId));
  const called = heroes.filter(
    (hero) =>
      !core.includes(hero.key) &&
      hero.classId !== classId &&
      !keep.includes(hero.classId) &&
      (ORIGIN[hero.classId as Build['classId']] !== undefined || count(hero.classId) > 1) &&
      calledBy(hero, classId) > 0 &&
      margin(hero) >= 0,
  );
  const hero = [...called].reverse().sort((x, y) => margin(y) - margin(x))[0];
  return hero ? takes(heroes, hero, classId) : null;
}

/**
 * The hero a class is given where nobody is called for it (owner 2026-12-10, «Добавить широко»:
 * the Bard and the Druid in most books with magic): a spare hero outside the smallest party, of
 * the first class in `from` the book has one of, whose description calls for its own class by
 * `loose` signs at most — a hero the lot gave a class, not one whose trade is it. The later in
 * the book's order among equals; null when the book has nobody to give.
 */
export function fillFor(
  heroes: readonly Listed[],
  classId: Build['classId'],
  core: readonly string[],
  from: readonly string[],
  loose = 0,
): { key: string; choice: BuildChoice } | null {
  const free = heroes.filter(
    (hero) =>
      !core.includes(hero.key) &&
      hero.classId !== classId &&
      from.includes(hero.classId) &&
      fit(hero, buildsOf(hero.classId)) <= loose,
  );
  const hero = [...free]
    .reverse()
    .sort((x, y) => from.indexOf(x.classId) - from.indexOf(y.classId))[0];
  return hero ? takes(heroes, hero, classId) : null;
}
