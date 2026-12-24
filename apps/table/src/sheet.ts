import type { Ability, Sheet } from './data.ts';
import { mod, SKILLS, WEAPONS } from './words.ts';

/**
 * A hero's numbers from the campaign's sheet (5e SRD arithmetic). In the product the rules package
 * computes these (`packages/rules`); the demo's own sums stay in this file.
 */
export const level = (sheet: Sheet): number => sheet.classes.reduce((sum, c) => sum + c.level, 0);

export const proficiency = (sheet: Sheet): number => 2 + Math.floor((level(sheet) - 1) / 4);

export const abilityMod = (sheet: Sheet, ability: Ability): number => mod(sheet.abilities[ability]);

/** A Bard's Jack of All Trades (from the second level): half the proficiency where there is none. */
export function jackOfAllTrades(sheet: Sheet): number {
  const at = sheet.classes.find((c) => c.classId === 'bard')?.level ?? 0;
  return at >= 2 ? Math.floor(proficiency(sheet) / 2) : 0;
}

export function skillBonus(sheet: Sheet, skill: string): number {
  const ability = SKILLS[skill]?.ability ?? 'int';
  const times = sheet.skills.expertise.includes(skill)
    ? 2
    : sheet.skills.proficient.includes(skill)
      ? 1
      : 0;
  return (
    abilityMod(sheet, ability) + (times === 0 ? jackOfAllTrades(sheet) : times * proficiency(sheet))
  );
}

export const saveBonus = (sheet: Sheet, ability: Ability): number =>
  abilityMod(sheet, ability) + (sheet.savingThrows.includes(ability) ? proficiency(sheet) : 0);

export const initiative = (sheet: Sheet): number =>
  abilityMod(sheet, 'dex') +
  (sheet.feats?.includes('alert') ? proficiency(sheet) : jackOfAllTrades(sheet));

export const passivePerception = (sheet: Sheet): number => 10 + skillBonus(sheet, 'perception');

/** A Monk's weapons besides the bare hand: simple melee ones, and the light martial ones. */
const MONK_WEAPONS = new Set([
  'unarmed',
  'quarterstaff',
  'spear',
  'dagger',
  'mace',
  'handaxe',
  'shortsword',
]);
const MARTIAL_DIE: readonly (readonly [number, number])[] = [
  [1, 6],
  [5, 8],
  [11, 10],
  [17, 12],
];

export function weaponRoll(sheet: Sheet, id: string): { attack: number; damage: string } | null {
  const weapon = WEAPONS[id];
  if (!weapon) return null;
  const strength = abilityMod(sheet, 'str');
  const dexterity = abilityMod(sheet, 'dex');
  // Martial Arts (offline Stage 1633): Dexterity, and the class's die where it is the larger.
  const monk = sheet.classes.find((c) => c.classId === 'monk')?.level ?? 0;
  const art = monk > 0 && MONK_WEAPONS.has(id);
  const used = weapon.ranged
    ? dexterity
    : weapon.finesse || art
      ? Math.max(strength, dexterity)
      : strength;
  const sides = MARTIAL_DIE.reduce((die, [from, value]) => (monk >= from ? value : die), 0);
  const own = Number(weapon.dice.split('к')[1] ?? 0);
  const dice = art && sides > own ? `1к${String(sides)}` : weapon.dice;
  const plus = used === 0 ? '' : used > 0 ? `+${String(used)}` : `−${String(-used)}`;
  return { attack: used + proficiency(sheet), damage: `${dice}${plus}` };
}

export function spellPower(sheet: Sheet): { ability: Ability; attack: number; dc: number } | null {
  const casting = sheet.spellcasting[0];
  if (!casting) return null;
  const value = abilityMod(sheet, casting.ability);
  return {
    ability: casting.ability,
    attack: value + proficiency(sheet),
    dc: 8 + value + proficiency(sheet),
  };
}
