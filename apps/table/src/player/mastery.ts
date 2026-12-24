import type { Sheet } from '../data.ts';
import { abilityMod, proficiency } from '../sheet.ts';
import { WEAPONS } from '../words.ts';

/**
 * Weapon Mastery (SRD 5.2.1): what a trained hand does with each arm beside the wound. The sheet names
 * no arms a hero has mastered, and a book's hero carries three at most — as many as the class may
 * master — so every arm of these classes has its technique.
 */
const TRAINED = new Set(['barbarian', 'fighter', 'paladin', 'ranger', 'rogue']);

type Mastery = 'sap' | 'vex' | 'topple' | 'push' | 'nick' | 'slow';
const OF: Readonly<Record<string, Mastery>> = {
  longsword: 'sap',
  mace: 'sap',
  spear: 'sap',
  handaxe: 'vex',
  rapier: 'vex',
  shortbow: 'vex',
  shortsword: 'vex',
  battleaxe: 'topple',
  quarterstaff: 'topple',
  warhammer: 'push',
  dagger: 'nick',
  longbow: 'slow',
  'light-crossbow': 'slow',
};
const SAYS: Readonly<Record<Mastery, readonly [name: string, text: (dc: number) => string]>> = {
  sap: ['Ослабить', () => 'попали — следующая атака цели до вашего хода с помехой.'],
  vex: ['Подловить', () => 'попали и ранили — ваша следующая атака по этой цели с преимуществом.'],
  topple: [
    'Опрокинуть',
    (dc) => `попали — цель делает спасбросок Телосложения, Сл ${String(dc)}, или падает с ног.`,
  ],
  push: ['Оттолкнуть', () => 'попали — цель не больше крупной отлетает на 10 футов.'],
  nick: [
    'Быстрый укол',
    () => 'второй удар лёгким оружием входит в саму атаку, бонусное действие цело.',
  ],
  slow: ['Замедлить', () => 'попали и ранили — скорость цели меньше на 10 футов до вашего хода.'],
};

/** The technique of an arm in this hero's hand, or null when the class has none. */
export function masteryOf(
  sheet: Sheet,
  weapon: string,
): { readonly name: string; readonly text: string } | null {
  if (!sheet.classes.some((x) => TRAINED.has(x.classId))) return null;
  const kind = OF[weapon];
  if (!kind) return null;
  const arm = WEAPONS[weapon];
  const [str, dex] = [abilityMod(sheet, 'str'), abilityMod(sheet, 'dex')];
  const hand = arm?.ranged ? dex : arm?.finesse ? Math.max(str, dex) : str;
  const [name, text] = SAYS[kind];
  return { name, text: text(8 + hand + proficiency(sheet)) };
}
