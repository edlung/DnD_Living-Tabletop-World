import type { Ability, Sheet } from '../data.ts';
import { abilityMod, level, spellPower } from '../sheet.ts';
import { potentSpellcasting } from './classes/druid.ts';
import { agonizingBlast } from './classes/warlock.ts';
import { MORE_SETS, MORE_SPELLS } from './spells-more.ts';
import { discipleBonus } from './subclass.ts';

/**
 * The spells a Cleric and a Wizard cast at the table (offline Stage 1470, ADR 0090): cantrips and
 * the first three circles of the 2024 rules (SRD 5.2.1), each with what the card rolls for it — a
 * spell attack, the damage or the healing — or the saving throw the target makes. The words are the
 * client's own short ones, as the class features' are; a book's hero keeps the spells its book
 * gave it and gets its class's standard set beside them (`spellsOf`).
 */
export interface Spell {
  readonly name: string;
  /** 0 is a cantrip. */
  readonly level: number;
  readonly cast: 'action' | 'bonus' | 'reaction';
  readonly range: string;
  readonly concentration?: true;
  readonly ritual?: true;
  /** What it does, in a line. */
  readonly line: string;
  /** A spell attack roll opens it. */
  readonly attack?: 'ranged' | 'melee';
  /** The saving throw its targets make against the caster's spell save DC. */
  readonly save?: Ability;
  /** What the card rolls: damage or healing; `mod` adds the spellcasting ability's modifier. */
  readonly dice?: {
    readonly kind: 'damage' | 'heal';
    readonly count: number;
    readonly sides: number;
    readonly plus?: number;
    readonly mod?: true;
    /** «каждая стрела»: the roll is one of several. */
    readonly each?: string;
  };
  /** With a slot of a higher circle. */
  readonly up?: string;
}

const FIRST_SPELLS: Readonly<Record<string, Spell>> = {
  // Cantrips
  'fire-bolt': {
    name: 'Огненный снаряд',
    level: 0,
    cast: 'action',
    range: '120 фт',
    line: 'Дальнобойная атака заклинанием: урон огнём. Горючий предмет, который никто не держит, загорается.',
    attack: 'ranged',
    dice: { kind: 'damage', count: 1, sides: 10 },
  },
  'ray-of-frost': {
    name: 'Луч холода',
    level: 0,
    cast: 'action',
    range: '60 фт',
    line: 'Дальнобойная атака заклинанием: урон холодом, скорость цели −10 фт до начала вашего следующего хода.',
    attack: 'ranged',
    dice: { kind: 'damage', count: 1, sides: 8 },
  },
  'mage-hand': {
    name: 'Волшебная рука',
    level: 0,
    cast: 'action',
    range: '30 фт',
    line: 'Призрачная рука на минуту: берёт, несёт до 10 фунтов, открывает дверь или сосуд. Не атакует.',
  },
  light: {
    name: 'Свет',
    level: 0,
    cast: 'action',
    range: 'касание',
    line: 'Предмет час светит: яркий свет на 20 фт и тусклый ещё на 20.',
  },
  'sacred-flame': {
    name: 'Священное пламя',
    level: 0,
    cast: 'action',
    range: '60 фт',
    line: 'Сияние сходит на цель: спасбросок Ловкости, укрытие не помогает. Провал — урон излучением.',
    save: 'dex',
    dice: { kind: 'damage', count: 1, sides: 8 },
  },
  guidance: {
    name: 'Указание',
    level: 0,
    cast: 'action',
    range: 'касание',
    concentration: true,
    line: 'До минуты: согласное существо прибавляет 1к4 к проверкам выбранного вами навыка.',
  },
  // The first circle
  'magic-missile': {
    name: 'Волшебная стрела',
    level: 1,
    cast: 'action',
    range: '120 фт',
    line: 'Три стрелы попадают без броска атаки, по одной цели или по разным: урон силовым полем.',
    dice: { kind: 'damage', count: 1, sides: 4, plus: 1, each: 'каждая стрела' },
    up: 'ещё стрела за каждый круг выше 1-го',
  },
  shield: {
    name: 'Щит',
    level: 1,
    cast: 'reaction',
    range: 'на себя',
    line: 'Реакцией на попадание по вам: +5 к КД до начала вашего следующего хода, и против этой атаки тоже. «Волшебная стрела» урона не наносит.',
  },
  'mage-armor': {
    name: 'Доспехи мага',
    level: 1,
    cast: 'action',
    range: 'касание',
    line: 'На 8 часов: КД согласного существа без доспехов — 13 + модификатор Ловкости.',
  },
  sleep: {
    name: 'Усыпление',
    level: 1,
    cast: 'action',
    range: '60 фт',
    concentration: true,
    line: 'Сфера радиусом 5 фт: спасбросок Мудрости. Провал — «Недееспособен» до конца своего хода, затем ещё спасбросок: провал — «Без сознания» до минуты; будит урон или встряска.',
    save: 'wis',
  },
  'burning-hands': {
    name: 'Огненные ладони',
    level: 1,
    cast: 'action',
    range: 'конус 15 фт',
    line: 'Все в конусе: спасбросок Ловкости. Провал — урон огнём, успех — половина.',
    save: 'dex',
    dice: { kind: 'damage', count: 3, sides: 6 },
    up: '+1к6 за каждый круг выше 1-го',
  },
  thunderwave: {
    name: 'Волна грома',
    level: 1,
    cast: 'action',
    range: 'куб 15 фт от вас',
    line: 'Все в кубе: спасбросок Телосложения. Провал — урон звуком и толчок на 10 фт; успех — половина, без толчка.',
    save: 'con',
    dice: { kind: 'damage', count: 2, sides: 8 },
    up: '+1к8 за каждый круг выше 1-го',
  },
  'detect-magic': {
    name: 'Обнаружение магии',
    level: 1,
    cast: 'action',
    range: 'на себя',
    concentration: true,
    ritual: true,
    line: 'До 10 минут чувствуете магию в 30 футах; действием «Магия» видите ауру и школу.',
  },
  'cure-wounds': {
    name: 'Лечение ран',
    level: 1,
    cast: 'action',
    range: 'касание',
    line: 'Существо, которого вы коснулись, восстанавливает хиты.',
    dice: { kind: 'heal', count: 2, sides: 8, mod: true },
    up: '+2к8 за каждый круг выше 1-го',
  },
  'healing-word': {
    name: 'Лечащее слово',
    level: 1,
    cast: 'bonus',
    range: '60 фт',
    line: 'Существо, которое вы видите, восстанавливает хиты.',
    dice: { kind: 'heal', count: 2, sides: 4, mod: true },
    up: '+2к4 за каждый круг выше 1-го',
  },
  bless: {
    name: 'Благословение',
    level: 1,
    cast: 'action',
    range: '30 фт',
    concentration: true,
    line: 'До минуты: до трёх существ прибавляют 1к4 к броскам атаки и спасброскам.',
    up: 'ещё существо за каждый круг выше 1-го',
  },
  'guiding-bolt': {
    name: 'Направленный снаряд',
    level: 1,
    cast: 'action',
    range: '120 фт',
    line: 'Дальнобойная атака заклинанием: урон излучением, и следующая атака по цели до конца вашего следующего хода — с преимуществом.',
    attack: 'ranged',
    dice: { kind: 'damage', count: 4, sides: 6 },
    up: '+1к6 за каждый круг выше 1-го',
  },
  'shield-of-faith': {
    name: 'Щит веры',
    level: 1,
    cast: 'bonus',
    range: '60 фт',
    concentration: true,
    line: 'До 10 минут: +2 к КД одного существа.',
  },
  // The second circle
  'misty-step': {
    name: 'Туманный шаг',
    level: 2,
    cast: 'bonus',
    range: 'на себя',
    line: 'Телепортация на 30 футов в свободное место, которое вы видите.',
  },
  'scorching-ray': {
    name: 'Палящий луч',
    level: 2,
    cast: 'action',
    range: '120 фт',
    line: 'Три луча, по одной цели или по разным: на каждый — своя дальнобойная атака заклинанием и урон огнём.',
    attack: 'ranged',
    dice: { kind: 'damage', count: 2, sides: 6, each: 'каждый луч' },
    up: 'ещё луч за каждый круг выше 2-го',
  },
  invisibility: {
    name: 'Невидимость',
    level: 2,
    cast: 'action',
    range: 'касание',
    concentration: true,
    line: 'До часа существо «Невидимо»; кончается, когда оно атакует, наносит урон или колдует.',
    up: 'ещё существо за каждый круг выше 2-го',
  },
  shatter: {
    name: 'Дребезги',
    level: 2,
    cast: 'action',
    range: '60 фт',
    line: 'Сфера радиусом 10 фт: спасбросок Телосложения (конструкты — с помехой). Провал — урон звуком, успех — половина.',
    save: 'con',
    dice: { kind: 'damage', count: 3, sides: 8 },
    up: '+1к8 за каждый круг выше 2-го',
  },
  'hold-person': {
    name: 'Удержание личности',
    level: 2,
    cast: 'action',
    range: '60 фт',
    concentration: true,
    line: 'Гуманоид: спасбросок Мудрости. Провал — «Парализован» до минуты; в конце каждого своего хода повторяет спасбросок.',
    save: 'wis',
    up: 'ещё гуманоид за каждый круг выше 2-го',
  },
  aid: {
    name: 'Подмога',
    level: 2,
    cast: 'action',
    range: '30 фт',
    line: 'На 8 часов: у трёх существ максимум и текущие хиты +5.',
    up: '+5 хитов за каждый круг выше 2-го',
  },
  'lesser-restoration': {
    name: 'Малое восстановление',
    level: 2,
    cast: 'bonus',
    range: 'касание',
    line: 'Снимает одно состояние: «Ослеплён», «Оглох», «Парализован» или «Отравлен».',
  },
  'spiritual-weapon': {
    name: 'Божественное оружие',
    level: 2,
    cast: 'bonus',
    range: '60 фт',
    concentration: true,
    line: 'До минуты: призрачное оружие бьёт рукопашной атакой заклинанием; в следующие ходы бонусным действием — сдвинуть на 20 фт и ударить снова.',
    attack: 'melee',
    dice: { kind: 'damage', count: 1, sides: 8, mod: true },
    up: '+1к8 за каждый круг выше 2-го',
  },
  // The third circle
  fireball: {
    name: 'Огненный шар',
    level: 3,
    cast: 'action',
    range: '150 фт',
    line: 'Сфера радиусом 20 фт: спасбросок Ловкости. Провал — урон огнём, успех — половина.',
    save: 'dex',
    dice: { kind: 'damage', count: 8, sides: 6 },
    up: '+1к6 за каждый круг выше 3-го',
  },
  'lightning-bolt': {
    name: 'Молния',
    level: 3,
    cast: 'action',
    range: 'линия 100 фт',
    line: 'Линия шириной 5 фт: спасбросок Ловкости. Провал — урон электричеством, успех — половина.',
    save: 'dex',
    dice: { kind: 'damage', count: 8, sides: 6 },
    up: '+1к6 за каждый круг выше 3-го',
  },
  counterspell: {
    name: 'Контрзаклинание',
    level: 3,
    cast: 'reaction',
    range: '60 фт',
    line: 'Реакцией на заклинание, которое творят у вас на глазах: спасбросок Телосложения. Провал — заклинание не срабатывает, действие потрачено, ячейка цела.',
    save: 'con',
  },
  fly: {
    name: 'Полёт',
    level: 3,
    cast: 'action',
    range: 'касание',
    concentration: true,
    line: 'До 10 минут: скорость полёта 60 фт, можно парить. Кончится в воздухе — существо падает.',
    up: 'ещё существо за каждый круг выше 3-го',
  },
  'dispel-magic': {
    name: 'Рассеивание магии',
    level: 3,
    cast: 'action',
    range: '120 фт',
    line: 'На цели кончаются заклинания до 3-го круга. Для более сильных — проверка вашей заклинательной характеристики, Сл 10 + круг заклинания.',
    up: 'без проверки кончаются заклинания до круга вашей ячейки',
  },
  'mass-healing-word': {
    name: 'Множественное лечащее слово',
    level: 3,
    cast: 'bonus',
    range: '60 фт',
    line: 'До шести существ, которых вы видите, восстанавливают хиты (один бросок на всех).',
    dice: { kind: 'heal', count: 2, sides: 4, mod: true },
    up: '+1к4 за каждый круг выше 3-го',
  },
  revivify: {
    name: 'Возрождение',
    level: 3,
    cast: 'action',
    range: 'касание',
    line: 'Существо, умершее не больше минуты назад, оживает с 1 хитом. Нужен алмаз от 300 зм: он расходуется.',
  },
  'spirit-guardians': {
    name: 'Духовные стражи',
    level: 3,
    cast: 'action',
    range: 'на 15 фт вокруг вас',
    concentration: true,
    line: 'До 10 минут духи кружат вокруг вас: скорость врагов вдвое меньше; враг, вошедший туда или кончивший там ход, — спасбросок Мудрости. Провал — урон излучением, успех — половина.',
    save: 'wis',
    dice: { kind: 'damage', count: 3, sides: 8 },
    up: '+1к8 за каждый круг выше 3-го',
  },
};

/** Every spell the card knows: the first four classes' here, the others' in `spells-more.ts`. */
export const SPELLS: Readonly<Record<string, Spell>> = { ...FIRST_SPELLS, ...MORE_SPELLS };

/**
 * The standard set of a class by its level: what a hero of the book has prepared beside the spells
 * its book names. The numbers follow the class tables loosely (three cantrips; six spells of the
 * circles at the 3rd level, nine at the 5th) so a card stays short enough to read at the table.
 */
const FIRST_SETS: Readonly<Record<string, readonly (readonly [number, string])[]>> = {
  cleric: [
    [1, 'sacred-flame'],
    [1, 'guidance'],
    [1, 'light'],
    [1, 'healing-word'],
    [1, 'guiding-bolt'],
    [1, 'shield-of-faith'],
    [1, 'detect-magic'],
    // The Life Domain's own (always prepared from the 3rd level; `subclass.ts`).
    [3, 'bless'],
    [3, 'cure-wounds'],
    [3, 'aid'],
    [3, 'lesser-restoration'],
    [3, 'spiritual-weapon'],
    [3, 'hold-person'],
    [5, 'mass-healing-word'],
    [5, 'revivify'],
    [5, 'spirit-guardians'],
    [5, 'dispel-magic'],
  ],
  wizard: [
    [1, 'fire-bolt'],
    [1, 'ray-of-frost'],
    [1, 'mage-hand'],
    [1, 'magic-missile'],
    [1, 'shield'],
    [1, 'mage-armor'],
    [1, 'detect-magic'],
    [2, 'burning-hands'],
    [3, 'misty-step'],
    [3, 'scorching-ray'],
    [4, 'light'],
    [4, 'invisibility'],
    [5, 'fireball'],
    [5, 'counterspell'],
    [6, 'fly'],
    [7, 'shatter'],
    [8, 'dispel-magic'],
    [9, 'lightning-bolt'],
    [10, 'sleep'],
    [11, 'hold-person'],
    [12, 'thunderwave'],
  ],
};

const SETS: Readonly<Record<string, readonly (readonly [number, string])[]>> = {
  ...FIRST_SETS,
  ...MORE_SETS,
};

/** The highest circle the sheet has slots for. */
function topCircle(sheet: Sheet): number {
  let top = 0;
  sheet.spellSlots.max.forEach((n, i) => {
    if (n > 0) top = i + 1;
  });
  return top;
}

/**
 * The spells on a hero's card: the book's own first (with their pictures), then its class's set at
 * its level, each once, cantrips first and by circle. Only a hero the book made a spellcaster has
 * any: a world without magic stays without it.
 */
export function spellsOf<T extends { readonly id: string }>(
  sheet: Sheet,
  own: readonly T[],
): readonly (T | { readonly id: string })[] {
  if (own.length === 0 || !spellPower(sheet)) return [];
  const top = topCircle(sheet);
  const list: (T | { readonly id: string })[] = own.filter((s) => SPELLS[s.id]);
  for (const c of sheet.classes) {
    for (const [from, id] of SETS[c.classId] ?? []) {
      const spell = SPELLS[id];
      if (!spell || c.level < from || spell.level > top) continue;
      if (!list.some((s) => s.id === id)) list.push({ id });
    }
  }
  return list
    .map((s, at) => ({ s, at }))
    .sort((a, b) => (SPELLS[a.s.id]?.level ?? 0) - (SPELLS[b.s.id]?.level ?? 0) || a.at - b.at)
    .map((entry) => entry.s);
}

/** A cantrip's dice grow with the hero: at the 5th, 11th and 17th level. */
const cantripDice = (at: number): number =>
  1 + Number(at >= 5) + Number(at >= 11) + Number(at >= 17);

/** What the card rolls for a spell's damage or healing: «2к8+3», or null when it rolls nothing. */
export function spellDice(sheet: Sheet, id: string): string | null {
  const spell = SPELLS[id];
  const power = spellPower(sheet);
  if (!spell?.dice || !power) return null;
  const d = spell.dice;
  // A cantrip of several beams grows in beams, not in dice (a Warlock's blast).
  const count = spell.level === 0 && !d.each ? d.count * cantripDice(level(sheet)) : d.count;
  // A Life cleric's healing with a slot gives more (Disciple of Life).
  const life = d.kind === 'heal' && spell.level > 0 ? discipleBonus(sheet, spell.level) : 0;
  // A Druid's Potent Spellcasting adds to a cantrip's damage.
  const potent = d.kind === 'damage' && spell.level === 0 ? potentSpellcasting(sheet) : 0;
  const plus =
    (d.plus ?? 0) +
    (d.mod ? abilityMod(sheet, power.ability) : 0) +
    life +
    potent +
    agonizingBlast(sheet, id);
  const tail = plus === 0 ? '' : plus > 0 ? `+${String(plus)}` : `−${String(-plus)}`;
  return `${String(count)}к${String(d.sides)}${tail}`;
}

export const CAST: Readonly<Record<Spell['cast'], string>> = {
  action: 'действие',
  bonus: 'бонусное действие',
  reaction: 'реакция',
};

/** «Заговоры», «1 круг». */
export const circleName = (circle: number): string =>
  circle === 0 ? 'Заговоры' : `${String(circle)} круг`;
