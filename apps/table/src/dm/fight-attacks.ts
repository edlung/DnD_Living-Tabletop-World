import type { Campaign, Encounter, Foe, Hero } from '../data.ts';
import type { Fighter } from '../link.ts';
import { weaponRoll } from '../sheet.ts';
import { WEAPONS } from '../words.ts';

/**
 * The attacks the book can roll for a figure: a foe's from its block, and — since the playtest of
 * 2026-12-09 (finding 10) — a hero's weapons, for a hero with no phone whose hit points the DM
 * keeps. A hero's weapon is shaped as a foe's attack, so the same steps serve both: the target,
 * advantage and reach, the roll, the damage. The book's weapons carry no ranges: a ranged one is
 * given a short bow's (80/320 feet).
 */
export type Attack = Foe['statBlock']['attacks'][number];

export function foeOf(campaign: Campaign, encounter: Encounter, f: Fighter): Foe | null {
  const key = f.source ?? f.id;
  if (encounter.foes[key]) return encounter.foes[key];
  for (const e of campaign.encounters) if (e.foes[key]) return e.foes[key];
  return null;
}

export const heroOf = (campaign: Campaign, f: Fighter): Hero | null =>
  f.kind === 'hero' ? (campaign.heroes.find((x) => x.key === (f.source ?? f.id)) ?? null) : null;

export function heroAttacks(hero: Hero): Attack[] {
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

/** The attack an attempt or a waiting target names by its index; null for a roll that was heard. */
export function attackOf(
  campaign: Campaign,
  encounter: Encounter | null,
  f: Fighter | undefined,
  index: number | null,
): Attack | null {
  if (!encounter || !f || index === null) return null;
  return allAttacks(campaign, encounter, f)[index] ?? null;
}
