import type { Sheet } from '../data.ts';
import type { RollResult } from '../roll.ts';
import { CLASSES } from '../words.ts';
import { abilityMod } from '../sheet.ts';
import { berserker } from './classes/barbarian.ts';
import { lore } from './classes/bard.ts';
import { land } from './classes/druid.ts';
import { openHand } from './classes/monk.ts';
import { devotion } from './classes/paladin.ts';
import { hunter } from './classes/ranger.ts';
import { draconic } from './classes/sorcerer.ts';
import { fiend } from './classes/warlock.ts';
import type { Feature } from './features.ts';

/**
 * The subclass a hero takes at 3rd level (offline Stage 1410, ADR 0085): the one SRD 5.2.1 gives
 * each class of the library's heroes — the Champion, the Thief, the Life Domain, the Evoker. The
 * campaigns record none, and the SRD has no other, so every hero of these classes is of this
 * subclass from the 3rd level. Its features at the hero's level, in the card's words and with the
 * hero's numbers; a choice the sheet does not record (the Champion's second Fighting Style) is left
 * out, as the class's own are.
 */
export interface Subclass {
  readonly id: string;
  readonly name: string;
}

export const SUBCLASS_LEVEL = 3;

export const SUBCLASSES: Readonly<Record<string, Subclass>> = {
  fighter: { id: 'champion', name: 'Чемпион' },
  rogue: { id: 'thief', name: 'Вор' },
  cleric: { id: 'life', name: 'Домен Жизни' },
  wizard: { id: 'evoker', name: 'Воплотитель' },
  barbarian: { id: 'berserker', name: 'Путь берсерка' },
  monk: { id: 'open-hand', name: 'Воин открытой ладони' },
  paladin: { id: 'devotion', name: 'Клятва преданности' },
  ranger: { id: 'hunter', name: 'Охотник' },
  bard: { id: 'lore', name: 'Коллегия знаний' },
  druid: { id: 'land', name: 'Круг земли' },
  sorcerer: { id: 'draconic', name: 'Драконье чародейство' },
  warlock: { id: 'fiend', name: 'Покровитель-исчадие' },
};

/** The subclass of a class at a level, or null below the 3rd level or for another class. */
export const subclassOf = (classId: string, at: number): Subclass | null =>
  at >= SUBCLASS_LEVEL ? (SUBCLASSES[classId] ?? null) : null;

/** «Воин, 3 уровень · Чемпион»: the hero's classes with their subclasses, as the card, the book and the TV say them. */
export const classLine = (sheet: Sheet): string =>
  sheet.classes
    .map((c) => {
      const sub = subclassOf(c.classId, c.level);
      return `${CLASSES[c.classId] ?? c.classId}, ${String(c.level)} уровень${sub ? ` · ${sub.name}` : ''}`;
    })
    .join(' · ');

const levelOf = (sheet: Sheet, classId: string): number =>
  sheet.classes.find((c) => c.classId === classId)?.level ?? 0;

/**
 * The lowest d20 face that is a critical hit for the sheet's weapon attacks: 20, 19 for a Champion
 * (Improved Critical), 18 from the 15th level (Superior Critical).
 */
export function critFrom(sheet: Sheet): number {
  const at = levelOf(sheet, 'fighter');
  return at >= 15 ? 18 : at >= SUBCLASS_LEVEL ? 19 : 20;
}

/** Rolls the Champion makes with advantage (Remarkable Athlete): initiative and Athletics. */
export function athleteEdge(sheet: Sheet, label: string): boolean {
  return levelOf(sheet, 'fighter') >= SUBCLASS_LEVEL && /^(Инициатива|Атлетика)$/.test(label);
}

/** The d20 a roll keeps (the higher or lower of two), or null for a roll without one. */
export const keptD20 = (result: RollResult): number | null =>
  result.dice.find((d) => d.sides === 20 && d.dropped !== true)?.value ?? null;

/**
 * The line a weapon attack's throw adds for a Champion's 19 (or 18): a critical hit the natural 20
 * rule alone would not see. Empty for any other roll.
 */
export function critNote(sheet: Sheet, label: string, result: RollResult): string {
  const face = keptD20(result);
  const from = critFrom(sheet);
  if (!/: атака$/.test(label) || face === null || face === 20 || face < from) return '';
  return `Критическое попадание: ${String(face)} на к20 — ${from === 18 ? 'Превосходный' : 'Улучшенный'} критический удар Чемпиона.`;
}

/** A Champion of the 18th level (Survivor): death saves with advantage, 18 counts as 20. */
export const survivor = (sheet: Sheet): boolean => levelOf(sheet, 'fighter') >= 18;

/** The extra hit points a Life cleric's healing spell gives with a slot of `circle` (Disciple of Life). */
export const discipleBonus = (sheet: Sheet, circle: number): number =>
  levelOf(sheet, 'cleric') >= SUBCLASS_LEVEL ? 2 + circle : 0;

function champion(at: number, sheet: Sheet): Feature[] {
  const con = abilityMod(sheet, 'con');
  const list: Feature[] = [
    {
      id: 'improved-critical',
      name: at >= 15 ? 'Превосходный критический удар' : 'Улучшенный критический удар',
      text: `Атака оружием или безоружный удар — критическое попадание при ${at >= 15 ? '18–20' : '19–20'} на к20. Карточка и книга мастера считают это сами.`,
    },
    {
      id: 'remarkable-athlete',
      name: 'Выдающийся атлет',
      text: 'Преимущество на инициативу и проверки Силы (Атлетика) — карточка бросает их с преимуществом. После критического попадания можно переместиться на половину скорости, не провоцируя атак.',
    },
  ];
  if (at >= 10)
    list.push({
      id: 'heroic-warrior',
      name: 'Героический воин',
      text: 'В бою, в начале своего хода, получите Героическое вдохновение, если его нет, — отметьте «Вдохновение».',
    });
  if (at >= 18)
    list.push({
      id: 'survivor',
      name: 'Выживший',
      text: `Спасброски от смерти с преимуществом, 18–20 считается за 20 — карточка учитывает. В начале хода, если хитов не больше половины и не 0, восстановите ${String(Math.max(1, 5 + con))} хитов.`,
    });
  return list;
}

function thief(at: number): Feature[] {
  const list: Feature[] = [
    {
      id: 'fast-hands',
      name: 'Быстрые руки',
      text: 'Бонусным действием: проверка Ловкости (Ловкость рук) — вскрыть замок или обезвредить ловушку воровскими инструментами, обчистить карман; или действие «Воспользоваться», или «Магия» волшебным предметом.',
    },
    {
      id: 'second-story-work',
      name: 'Домушник',
      text: 'Скорость лазания равна вашей скорости. Дальность прыжка можно считать по Ловкости вместо Силы.',
    },
  ];
  if (at >= 9)
    list.push({
      id: 'supreme-sneak',
      name: 'Превосходная скрытность',
      text: 'Новый эффект Коварного удара — Скрытный удар (1к6): если вы невидимы после Засады, эта атака не снимает невидимость, когда к концу хода вы за укрытием на три четверти или полным.',
    });
  if (at >= 13)
    list.push({
      id: 'use-magic-device',
      name: 'Использование магических устройств',
      text: 'Настройка до четырёх предметов. Тратя заряд, бросьте к6: на 6 заряд не тратится. Любой свиток заклинания — заклинательная характеристика Интеллект; выше 1-го круга — сначала проверка Интеллекта (Магия) Сл 10 + круг.',
    });
  if (at >= 17)
    list.push({
      id: 'thiefs-reflexes',
      name: 'Воровские рефлексы',
      text: 'В первом раунде боя у вас два хода: первый по инициативе, второй — по инициативе минус 10.',
    });
  return list;
}

/** The Life Domain's spells, always prepared, by the cleric level that brings them. */
const LIFE_SPELLS: readonly (readonly [number, string])[] = [
  [3, 'Подмога, Благословение, Лечение ран, Малое восстановление'],
  [5, 'Множественное лечащее слово, Возрождение'],
  [7, 'Аура жизни, Защита от смерти'],
  [9, 'Высшее восстановление, Множественное лечение ран'],
];

function life(at: number): Feature[] {
  const spells = LIFE_SPELLS.filter(([from]) => at >= from).map(([, names]) => names);
  const list: Feature[] = [
    {
      id: 'disciple-of-life',
      name: 'Последователь жизни',
      text: 'Заклинание с ячейкой, восстанавливающее хиты, лечит каждого ещё на 2 + круг ячейки. «Лечение» на карточке уже прибавляет это для 1-го круга.',
    },
    {
      id: 'life-spells',
      name: 'Заклинания домена',
      text: `Всегда подготовлены и не считаются в числе подготовленных: ${spells.join('; ')}.`,
    },
    {
      id: 'preserve-life',
      name: 'Сохранение жизни',
      text: `Божественный канал, действие «Магия»: распределите ${String(5 * at)} хитов между Ранеными существами в 30 футах — не выше половины максимума каждого. Тратит использование Божественного канала.`,
    },
  ];
  if (at >= 6)
    list.push({
      id: 'blessed-healer',
      name: 'Благословенный целитель',
      text: 'Вылечили ячейкой другое существо — сами восстановите 2 + круг ячейки хитов.',
    });
  if (at >= 17)
    list.push({
      id: 'supreme-healing',
      name: 'Высшее исцеление',
      text: 'Лечение костями: вместо броска берите наибольшее значение каждой кости.',
    });
  return list;
}

function evoker(at: number, sheet: Sheet): Feature[] {
  const int = Math.max(0, abilityMod(sheet, 'int'));
  const list: Feature[] = [
    {
      id: 'evocation-savant',
      name: 'Знаток воплощения',
      text: 'Два заклинания воплощения волшебника до 2-го круга — в книгу бесплатно; с каждым новым кругом ячеек — ещё одно воплощение этого круга.',
    },
    {
      id: 'potent-cantrip',
      name: 'Мощный заговор',
      text: 'Заговор урона промахнулся или цель преуспела в спасброске — она всё равно получает половину урона, без других эффектов.',
    },
  ];
  if (at >= 6)
    list.push({
      id: 'sculpt-spells',
      name: 'Аккуратные заклинания',
      text: 'Заклинание воплощения по видимым вам существам: выберите 1 + круг заклинания из них — они преуспевают в спасброске и не получают урона там, где получили бы половину.',
    });
  if (at >= 10)
    list.push({
      id: 'empowered-evocation',
      name: 'Усиленное воплощение',
      text: `+${String(int)} к одному броску урона заклинания воплощения волшебника.`,
    });
  if (at >= 14)
    list.push({
      id: 'overchannel',
      name: 'Перегрузка',
      text: 'Заклинание волшебника 1–5 круга с уроном — максимальный урон без броска. Повтор до долгого отдыха: 2к12 некротического урона вам за каждый круг, и ещё 1к12 за каждый следующий раз; сопротивление и иммунитет не помогают.',
      uses: { max: 1, recharge: 'long' },
    });
  return list;
}

/** The subclass's features of one class at its level, each marked with the subclass's name. */
export function subclassFeatures(classId: string, at: number, sheet: Sheet): Feature[] {
  const sub = subclassOf(classId, at);
  if (!sub) return [];
  const list =
    sub.id === 'champion'
      ? champion(at, sheet)
      : sub.id === 'thief'
        ? thief(at)
        : sub.id === 'life'
          ? life(at)
          : sub.id === 'berserker'
            ? berserker(at, sheet)
            : sub.id === 'open-hand'
              ? openHand(at, sheet)
              : sub.id === 'devotion'
                ? devotion(at, sheet)
                : sub.id === 'hunter'
                  ? hunter(at)
                  : sub.id === 'lore'
                    ? lore(at, sheet)
                    : sub.id === 'land'
                      ? land(at, sheet)
                      : sub.id === 'draconic'
                        ? draconic(at, sheet)
                        : sub.id === 'fiend'
                          ? fiend(at, sheet)
                          : evoker(at, sheet);
  return list.map((f) => ({ ...f, from: sub.name }));
}
