import type { Ability } from './data.ts';
import { h, type Html } from './html.ts';

/** The demo's interface words (Russian; the product's own dictionaries are `apps/web/src/i18n/`). */
export const ABILITY: Readonly<Record<Ability, { short: string; name: string }>> = {
  str: { short: 'СИЛ', name: 'Сила' },
  dex: { short: 'ЛОВ', name: 'Ловкость' },
  con: { short: 'ТЕЛ', name: 'Телосложение' },
  int: { short: 'ИНТ', name: 'Интеллект' },
  wis: { short: 'МДР', name: 'Мудрость' },
  cha: { short: 'ХАР', name: 'Харизма' },
};

export const ABILITIES: readonly Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const SKILLS: Readonly<Record<string, { name: string; ability: Ability }>> = {
  acrobatics: { name: 'Акробатика', ability: 'dex' },
  'animal-handling': { name: 'Уход за животными', ability: 'wis' },
  arcana: { name: 'Магия', ability: 'int' },
  athletics: { name: 'Атлетика', ability: 'str' },
  deception: { name: 'Обман', ability: 'cha' },
  history: { name: 'История', ability: 'int' },
  insight: { name: 'Проницательность', ability: 'wis' },
  intimidation: { name: 'Запугивание', ability: 'cha' },
  investigation: { name: 'Анализ', ability: 'int' },
  medicine: { name: 'Медицина', ability: 'wis' },
  nature: { name: 'Природа', ability: 'int' },
  perception: { name: 'Внимательность', ability: 'wis' },
  performance: { name: 'Выступление', ability: 'cha' },
  persuasion: { name: 'Убеждение', ability: 'cha' },
  religion: { name: 'Религия', ability: 'int' },
  'sleight-of-hand': { name: 'Ловкость рук', ability: 'dex' },
  stealth: { name: 'Скрытность', ability: 'dex' },
  survival: { name: 'Выживание', ability: 'wis' },
};

export const CLASSES: Readonly<Record<string, string>> = {
  fighter: 'Воин',
  rogue: 'Плут',
  cleric: 'Жрец',
  wizard: 'Волшебник',
  ranger: 'Следопыт',
  bard: 'Бард',
  paladin: 'Паладин',
  druid: 'Друид',
  monk: 'Монах',
  warlock: 'Колдун',
  sorcerer: 'Чародей',
  barbarian: 'Варвар',
};

/** The SRD weapons the heroes carry: damage and the ability the attack uses. */
export const WEAPONS: Readonly<
  Record<
    string,
    {
      name: string;
      dice: string;
      type: string;
      finesse?: boolean;
      ranged?: boolean;
      /** Thrown: its normal and its long range in feet. */
      thrown?: readonly [number, number];
    }
  >
> = {
  longsword: { name: 'Длинный меч', dice: '1к8', type: 'рубящий' },
  handaxe: { name: 'Ручной топор', dice: '1к6', type: 'рубящий', thrown: [20, 60] },
  rapier: { name: 'Рапира', dice: '1к8', type: 'колющий', finesse: true },
  shortbow: { name: 'Короткий лук', dice: '1к6', type: 'колющий', ranged: true },
  quarterstaff: { name: 'Боевой посох', dice: '1к6', type: 'дробящий' },
  // The builds' weapons (offline Stage 1631).
  battleaxe: { name: 'Боевой топор', dice: '1к8', type: 'рубящий' },
  warhammer: { name: 'Боевой молот', dice: '1к8', type: 'дробящий' },
  mace: { name: 'Булава', dice: '1к6', type: 'дробящий' },
  shortsword: { name: 'Короткий меч', dice: '1к6', type: 'колющий', finesse: true },
  dagger: { name: 'Кинжал', dice: '1к4', type: 'колющий', finesse: true, thrown: [20, 60] },
  longbow: { name: 'Длинный лук', dice: '1к8', type: 'колющий', ranged: true },
  'light-crossbow': { name: 'Лёгкий арбалет', dice: '1к8', type: 'колющий', ranged: true },
  spear: { name: 'Копьё', dice: '1к6', type: 'колющий', thrown: [20, 60] },
  // A Monk's own (offline Stage 1633): its die grows with the level (`sheet.ts` `weaponRoll`).
  unarmed: { name: 'Безоружный удар', dice: '1к6', type: 'дробящий', finesse: true },
};

const DAMAGE: Readonly<Record<string, string>> = {
  piercing: 'колющий',
  slashing: 'рубящий',
  bludgeoning: 'дробящий',
  acid: 'кислота',
  fire: 'огонь',
  cold: 'холод',
  poison: 'яд',
  necrotic: 'некротический',
  psychic: 'психический',
  force: 'силовой',
};
export const damageType = (type: string): string => DAMAGE[type] ?? type;

const ORDINAL = [
  'первый',
  'второй',
  'третий',
  'четвёртый',
  'пятый',
  'шестой',
  'седьмой',
  'восьмой',
  'девятый',
  'десятый',
  'одиннадцатый',
  'двенадцатый',
];
/** "Вечер третий": a chapter is an evening at the table. */
export const evening = (n: number): string => `Вечер ${ORDINAL[n - 1] ?? String(n)}`;

/** A modifier as the sheet writes it: +3, −1, +0. */
export const signed = (n: number): string => (n < 0 ? `−${String(-n)}` : `+${String(n)}`);

export const mod = (score: number): number => Math.floor((score - 10) / 2);

/** «4-й»: held together, or a narrow line breaks it at the hyphen. */
export const ordinal = (n: number): Html => h`<span class="whole">${n}-й</span>`;

/** Russian plural: 1 минута, 2 минуты, 5 минут. */
export function plural(n: number, one: string, few: string, many: string): string {
  const tens = n % 100;
  const units = n % 10;
  if (tens > 10 && tens < 20) return many;
  if (units === 1) return one;
  if (units >= 2 && units <= 4) return few;
  return many;
}

/** «2 раунда». */
export const roundsOf = (n: number): string =>
  `${String(n)} ${plural(n, 'раунд', 'раунда', 'раундов')}`;
/** Hit points with their number: 1 хит, 2 хита, 5 хитов (the playtest of 2026-12-09 read «−1 хитов»). */
export const hits = (n: number): string => `${String(n)} ${plural(n, 'хит', 'хита', 'хитов')}`;
