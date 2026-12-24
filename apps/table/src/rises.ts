import { armorClass, BUILDS, CLASS } from './builds/builds.ts';
import type { Ability, Sheet } from './data.ts';
import { level } from './sheet.ts';
import { ABILITIES, mod, SKILLS } from './words.ts';

/**
 * How a hero grows by choice (ADR 0123, SRD 5.2.1): at the fourth level and at several later ones every
 * class gives a feat, two points of abilities or another one. What was chosen is kept with the hero
 * (`Kept.rises`); the sheet is worked out from it here, so a hero lowered a level and raised again
 * has the same rises.
 */
export type FeatId = 'alert' | 'skilled' | 'savage' | 'grappler';
export interface Rise {
  /** The level it came with. */
  readonly at: number;
  /** The class it was chosen for: a hero given another one chooses anew, and has this one back with it. */
  readonly of: string;
  /** When it was written down: of two words about one level the newer one holds. */
  readonly when: number;
  readonly up?: Readonly<Partial<Record<Ability, number>>>;
  readonly feat?: FeatId;
  /** The three of «Одарённый». */
  readonly skills?: readonly string[];
}
export const HIGHEST = 20;
export const POINTS = 2;
export const NEW_SKILLS = 3;

export const FEATS: Readonly<Record<FeatId, { readonly name: string; readonly text: string }>> = {
  alert: {
    name: 'Бдительный',
    text: 'К инициативе прибавляется бонус мастерства. Сразу после броска можно обменяться инициативой с согласным союзником.',
  },
  skilled: { name: 'Одарённый', text: 'Владение ещё тремя навыками на выбор.' },
  grappler: {
    name: 'Борец',
    text: 'Сила или Ловкость +1. Раз в ход удар без оружия и ранит, и хватает. По тому, кого вы держите, атаки с преимуществом, и тащить его не труднее, чем идти.',
  },
  savage: {
    name: 'Свирепый атакующий',
    text: 'Раз в ход, попав оружием, бросьте его кости урона дважды и возьмите любой из двух результатов.',
  },
};
/** The ability «Борец» raises, and who may take it. */
export const GRIP: readonly Ability[] = ['str', 'dex'];
const GRIP_LEAST = 13;

const EVERYONE = [4, 8, 12, 16, 19];
const MORE: Readonly<Record<string, readonly number[]>> = { fighter: [6, 14], rogue: [10] };

/** The levels at which a sheet of this class has chosen, or has to. */
export function riseLevels(sheet: Sheet): readonly number[] {
  const classId = sheet.classes[0]?.classId ?? '';
  const now = level(sheet);
  return [...EVERYONE, ...(MORE[classId] ?? [])].filter((at) => at <= now).sort((a, b) => a - b);
}

/** What was chosen for the class and the level the sheet stands at. */
export function risesNow(sheet: Sheet, rises: readonly Rise[] = []): readonly Rise[] {
  const due = riseLevels(sheet);
  return rises.filter((rise) => rise.of === sheet.classes[0]?.classId && due.includes(rise.at));
}
/** Those not chosen yet, the earliest first. */
export const risesOwed = (sheet: Sheet, rises?: readonly Rise[]): readonly number[] => {
  const mine = risesNow(sheet, rises);
  return riseLevels(sheet).filter((at) => !mine.some((rise) => rise.at === at));
};

const DAY = 86_400_000;
const LEAST_DAY = 1_700_000_000_000;

/** One rise read anew: a phone's word, a state file, a code. */
export function readRise(value: unknown, now = Date.now()): Rise | null {
  if (typeof value !== 'object' || value === null) return null;
  const { at, of, when, up, feat, skills } = value as Record<string, unknown>;
  if (typeof at !== 'number' || !Number.isInteger(at) || at < 1 || at > 20) return null;
  if (typeof of !== 'string' || !Object.hasOwn(CLASS, of)) return null;
  // A time out of range outranks nobody: a clock a day ahead would hold its word for ever.
  const said = typeof when === 'number' && when > LEAST_DAY && when < now + DAY ? when : 0;
  const head = { at, of, when: Math.round(said) };
  const given: Partial<Record<Ability, number>> = {};
  let sum = 0;
  for (const ability of ABILITIES) {
    const by = (up as Record<string, unknown> | null | undefined)?.[ability];
    if (by !== 1 && by !== 2) continue;
    given[ability] = by;
    sum += by;
  }
  if (feat === undefined) return sum === POINTS ? { ...head, up: given } : null;
  if (typeof feat !== 'string' || !Object.hasOwn(FEATS, feat)) return null;
  const id = feat as FeatId;
  if (id === 'grappler')
    return sum === 1 && GRIP.some((ability) => given[ability] === 1)
      ? { ...head, feat: id, up: given }
      : null;
  if (id !== 'skilled') return { ...head, feat: id };
  const chosen = (Array.isArray(skills) ? (skills as unknown[]) : []).filter(
    (one, i, all): one is string =>
      typeof one === 'string' && Object.hasOwn(SKILLS, one) && all.indexOf(one) === i,
  );
  return chosen.length === NEW_SKILLS ? { ...head, feat: id, skills: chosen } : null;
}

/** Two words about one hero laid together: a level of a class has one choice, the newer one. */
export function mergeRises(mine: readonly Rise[] = [], theirs: readonly Rise[] = []): Rise[] {
  const all = new Map<string, Rise>();
  for (const rise of [...mine, ...theirs]) {
    const key = `${rise.of}:${String(rise.at)}`;
    const was = all.get(key);
    if (!was || rise.when > was.when) all.set(key, rise);
  }
  return [...all.values()].sort((a, b) => a.at - b.at || a.of.localeCompare(b.of));
}
export const sameRises = (a: readonly Rise[] = [], b: readonly Rise[] = []): boolean =>
  JSON.stringify(mergeRises(a)) === JSON.stringify(mergeRises(b));

/** A hero's rises, one for a level of a class, in order. */
export const readRises = (value: unknown, now?: number): readonly Rise[] =>
  mergeRises(
    (Array.isArray(value) ? (value as unknown[]) : [])
      .slice(0, 30)
      .flatMap((one) => readRise(one, now) ?? []),
  );

/** The sheet with the rises of its level laid over it; `build` says what armour the hero wears. */
export function withRises(sheet: Sheet, rises: readonly Rise[], build: string | null): Sheet {
  const mine = risesNow(sheet, rises);
  if (!mine.length) return sheet;
  const abilities = { ...sheet.abilities };
  for (const { up } of mine)
    for (const ability of ABILITIES)
      abilities[ability] = Math.min(HIGHEST, abilities[ability] + (up?.[ability] ?? 0));
  const gained = level(sheet) * (mod(abilities.con) - mod(sheet.abilities.con));
  const made = build ? BUILDS[build] : undefined;
  const armour = made
    ? armorClass({ ...made, abilities }, false) -
      armorClass({ ...made, abilities: sheet.abilities }, false)
    : 0;
  return {
    ...sheet,
    abilities,
    hitPoints: { max: sheet.hitPoints.max + gained, current: sheet.hitPoints.current + gained },
    armorClass: sheet.armorClass + armour,
    skills: {
      ...sheet.skills,
      proficient: [
        ...new Set([...sheet.skills.proficient, ...mine.flatMap((x) => x.skills ?? [])]),
      ],
    },
    feats: mine.flatMap((rise) => rise.feat ?? []),
  };
}

const MAIN: Readonly<Record<string, Ability>> = {
  ...{ barbarian: 'str', paladin: 'str', monk: 'dex', ranger: 'dex', rogue: 'dex' },
  ...{ cleric: 'wis', druid: 'wis', wizard: 'int', bard: 'cha', sorcerer: 'cha', warlock: 'cha' },
};

/** What serves the hero best without a thought: the class's main ability, then Constitution. */
export function advice(sheet: Sheet): Readonly<Partial<Record<Ability, number>>> {
  const { abilities } = sheet;
  const main =
    MAIN[sheet.classes[0]?.classId ?? ''] ?? (abilities.dex > abilities.str ? 'dex' : 'str');
  const up: Partial<Record<Ability, number>> = {};
  let left = POINTS;
  for (const ability of [main, 'con', 'dex', 'wis', ...ABILITIES] as const) {
    const by = Math.min(left, HIGHEST - abilities[ability] - (up[ability] ?? 0));
    if (by <= 0) continue;
    up[ability] = (up[ability] ?? 0) + by;
    left -= by;
    if (!left) break;
  }
  return up;
}

/** Why the sheet may not take the feat; null when it may. */
export function featRefusal(sheet: Sheet, feat: FeatId): string | null {
  if (feat !== 'skilled' && sheet.feats?.includes(feat)) return 'Уже есть.';
  if (feat !== 'grappler') return null;
  return GRIP.some((ability) => sheet.abilities[ability] >= GRIP_LEAST)
    ? null
    : `Нужна Сила или Ловкость от ${String(GRIP_LEAST)}.`;
}
