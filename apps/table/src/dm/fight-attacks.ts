import type { Ability, Campaign, Encounter, Foe, Hero } from '../data.ts';
import type { AttackShape } from '../fight/rules.ts';
import type { Fighter } from '../link.ts';
import { spellDice, SPELLS, spellsOf } from '../player/spells.ts';
import { spellPower, weaponRoll } from '../sheet.ts';
import { WEAPONS } from '../words.ts';

/**
 * The attacks the book can roll for a figure: a foe's from its block, and — since the playtest of
 * 2026-12-09 (finding 10) — a hero's weapons, for a hero with no phone whose hit points the DM
 * keeps. A hero's weapon is shaped as a foe's attack, so the same steps serve both: the target,
 * advantage and reach, the roll, the damage. The book's weapons carry no ranges: a ranged one is
 * given a short bow's (80/320 feet). Since 2026-12-23 a hero without a phone has the spells too:
 * those with an attack roll among the attacks, those saved against as a burst (`burstsOf`).
 */
export type Attack = Foe['statBlock']['attacks'][number] & Pick<AttackShape, 'thrown'>;

export function foeOf(campaign: Campaign, encounter: Encounter, f: Fighter): Foe | null {
  const key = f.source ?? f.id;
  if (encounter.foes[key]) return encounter.foes[key];
  for (const e of campaign.encounters) if (e.foes[key]) return e.foes[key];
  return null;
}

export const heroOf = (campaign: Campaign, f: Fighter): Hero | null =>
  f.kind === 'hero' ? (campaign.heroes.find((x) => x.key === (f.source ?? f.id)) ?? null) : null;

export function heroAttacks(hero: Hero): Attack[] {
  return [...armsOf(hero), ...spellAttacks(hero)];
}

function armsOf(hero: Hero): Attack[] {
  return hero.weapons.flatMap((w): Attack[] => {
    const weapon = WEAPONS[w.id];
    const rolled = weaponRoll(hero.sheet, w.id);
    const dice = /^(\d+)к(\d+)([+−-]\d+)?$/.exec(rolled?.damage ?? '');
    if (!weapon || !rolled || !dice) return [];
    return [
      {
        name: weapon.name,
        bonus: rolled.attack,
        ...(weapon.ranged
          ? { kind: 'ranged', normalRangeFt: 80, longRangeFt: 320 }
          : weapon.thrown
            ? {
                reachFt: 5,
                normalRangeFt: weapon.thrown[0],
                longRangeFt: weapon.thrown[1],
                thrown: true as const,
              }
            : { reachFt: 5 }),
        damage: {
          count: Number(dice[1]),
          sides: Number(dice[2]),
          bonus: Number((dice[3] ?? '0').replace('−', '-')),
          type: weapon.type,
        },
      },
    ];
  });
}

const FORMULA = /^(\d+)к(\d+)([+−-]\d+)?$/;
const inFeet = (range: string): number => Number(/^\d+/.exec(range)?.[0] ?? 0) || 5;

/** The spells thrown at one target with a spell attack: after the weapons, so their places stay. */
function spellAttacks(hero: Hero): Attack[] {
  const power = spellPower(hero.sheet);
  if (!power) return [];
  return spellsOf(hero.sheet, hero.spells).flatMap(({ id }): Attack[] => {
    const spell = SPELLS[id];
    const dice = FORMULA.exec(spellDice(hero.sheet, id) ?? '');
    if (!spell?.attack || spell.dice?.kind !== 'damage' || !dice) return [];
    const feet = inFeet(spell.range);
    return [
      {
        name: spell.name,
        bonus: power.attack,
        ...(spell.attack === 'ranged'
          ? { kind: 'ranged', normalRangeFt: feet, longRangeFt: feet }
          : { reachFt: Math.max(5, feet) }),
        damage: {
          count: Number(dice[1]),
          sides: Number(dice[2]),
          bonus: Number((dice[3] ?? '0').replace('−', '-')),
          type: 'магия',
        },
      },
    ];
  });
}

/** A spell its targets save against: what is thrown for it, and against what they throw. */
export interface Burst {
  readonly name: string;
  readonly formula: string;
  readonly save: Ability;
  readonly dc: number;
  readonly line: string;
  /** A cantrip: whoever saves takes nothing. */
  readonly negates: boolean;
}
export function burstsOf(hero: Hero): Burst[] {
  const power = spellPower(hero.sheet);
  if (!power) return [];
  return spellsOf(hero.sheet, hero.spells).flatMap(({ id }): Burst[] => {
    const spell = SPELLS[id];
    const formula = spellDice(hero.sheet, id);
    return spell?.save && spell.dice?.kind === 'damage' && formula
      ? [
          {
            name: spell.name,
            formula,
            save: spell.save,
            dc: power.dc,
            line: spell.line,
            negates: spell.level === 0,
          },
        ]
      : [];
  });
}

/** What a Rogue adds to a blow that landed, or null: one die for every two levels, of a light arm. */
export function sneakOf(
  hero: Hero | null,
  weapon: string | undefined,
  critical: boolean,
): string | null {
  const level = hero?.sheet.classes.find((c) => c.classId === 'rogue')?.level ?? 0;
  const arm = Object.values(WEAPONS).find((x) => x.name === weapon);
  if (!level || !(arm?.finesse || arm?.ranged)) return null;
  return `${String(Math.ceil(level / 2) * (critical ? 2 : 1))}к6`;
}

/** Every attack the figure has in the book, whoever rolls it. */
function allAttacks(campaign: Campaign, encounter: Encounter, f: Fighter): readonly Attack[] {
  const hero = heroOf(campaign, f);
  if (hero) return heroAttacks(hero);
  return f.kind === 'hero' ? [] : (foeOf(campaign, encounter, f)?.statBlock.attacks ?? []);
}

/** The attacks the slip offers: a hero's only while the DM keeps the hero (no phone rolls them). */
export function attacksOf(campaign: Campaign, encounter: Encounter, f: Fighter): readonly Attack[] {
  return f.kind === 'hero' && !f.byDm ? [] : allAttacks(campaign, encounter, f);
}

/** The attack a roll names, whether it came from the sheet or a player's card. */
export function attackOf(
  campaign: Campaign,
  encounter: Encounter | null,
  f: Fighter | undefined,
  index: number | null,
): Attack | null {
  if (!encounter || !f || index === null) return null;
  return allAttacks(campaign, encounter, f)[index] ?? null;
}
