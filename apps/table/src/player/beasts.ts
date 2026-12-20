import type { Sheet } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { plural } from '../words.ts';

/**
 * The Druid's beast forms on the card (offline Stage 1770): the beasts a Druid of the hero's level
 * may become with Wild Shape, by the Beast Shapes table — Challenge Rating 1/4 and no flying from
 * the 2nd level, 1/2 from the 4th, 1 and flying from the 8th — with what the form fights with.
 * Every number is the SRD 5.2.1's own stat block (its «Animals»), read from the document's text,
 * not from memory; the hero keeps its own hit points, Intelligence, Wisdom and Charisma, and the
 * form's armour class, speed and attacks stand in for the hero's while it lasts.
 */
export interface Beast {
  readonly id: string;
  readonly name: string;
  /** Challenge Rating as a number: 0, 0.25, 0.5, 1. */
  readonly cr: number;
  readonly ac: number;
  readonly speed: string;
  readonly fly?: true;
  readonly attacks: readonly {
    readonly name: string;
    readonly bonus: number;
    /** «1к6+2», or a fixed «1». */
    readonly damage: string;
    readonly type: string;
    readonly more?: string;
  }[];
  /** Multiattack, traits and riders in a line. */
  readonly note?: string;
}

export const BEASTS: readonly Beast[] = [
  {
    id: 'rat',
    name: 'Крыса',
    cr: 0,
    ac: 10,
    speed: '20 фт, лазание 20 фт',
    attacks: [{ name: 'Укус', bonus: 2, damage: '1', type: 'колющий' }],
    note: 'Тёмное зрение 30 фт.',
  },
  {
    id: 'spider',
    name: 'Паук',
    cr: 0,
    ac: 12,
    speed: '20 фт, лазание 20 фт',
    attacks: [{ name: 'Укус', bonus: 4, damage: '1', type: 'колющий', more: '+1к4 ядом' }],
    note: 'Лазает по стенам и потолку, свободно ходит по паутине.',
  },
  {
    id: 'hawk',
    name: 'Ястреб',
    cr: 0,
    ac: 13,
    speed: '10 фт, полёт 60 фт',
    fly: true,
    attacks: [{ name: 'Когти', bonus: 5, damage: '1', type: 'рубящий' }],
    note: 'Внимательность +6.',
  },
  {
    id: 'riding-horse',
    name: 'Ездовая лошадь',
    cr: 0.25,
    ac: 11,
    speed: '60 фт',
    attacks: [{ name: 'Копыта', bonus: 5, damage: '1к8+3', type: 'дробящий' }],
  },
  {
    id: 'wolf',
    name: 'Волк',
    cr: 0.25,
    ac: 12,
    speed: '40 фт',
    attacks: [
      {
        name: 'Укус',
        bonus: 4,
        damage: '1к6+2',
        type: 'колющий',
        more: 'цель Среднего размера или меньше сбита с ног',
      },
    ],
    note: 'Тактика стаи: преимущество на атаку, если рядом с целью ваш союзник.',
  },
  {
    id: 'panther',
    name: 'Пантера',
    cr: 0.25,
    ac: 13,
    speed: '50 фт, лазание 40 фт',
    attacks: [{ name: 'Разрыв', bonus: 5, damage: '1к6+3', type: 'рубящий' }],
    note: 'Бонусным действием — Отход или Засада (Ловкий уход).',
  },
  {
    id: 'giant-badger',
    name: 'Гигантский барсук',
    cr: 0.25,
    ac: 13,
    speed: '30 фт, копание 10 фт',
    attacks: [{ name: 'Укус', bonus: 3, damage: '2к4+1', type: 'колющий' }],
    note: 'Тёмное зрение 60 фт.',
  },
  {
    id: 'boar',
    name: 'Кабан',
    cr: 0.25,
    ac: 11,
    speed: '40 фт',
    attacks: [
      {
        name: 'Клыки',
        bonus: 3,
        damage: '1к6+1',
        type: 'колющий',
        more: 'после разбега в 20+ фт прямо к цели: ещё 1к6, и цель Среднего размера или меньше сбита с ног',
      },
    ],
    note: 'Раненый (Окровавленный) атакует с преимуществом.',
  },
  {
    id: 'black-bear',
    name: 'Чёрный медведь',
    cr: 0.5,
    ac: 11,
    speed: '30 фт, лазание 30 фт, плавание 30 фт',
    attacks: [{ name: 'Разрыв', bonus: 4, damage: '1к6+2', type: 'рубящий' }],
    note: 'Две атаки Разрывом за действие.',
  },
  {
    id: 'ape',
    name: 'Обезьяна',
    cr: 0.5,
    ac: 12,
    speed: '30 фт, лазание 30 фт',
    attacks: [
      { name: 'Кулак', bonus: 5, damage: '1к4+3', type: 'дробящий' },
      {
        name: 'Камень',
        bonus: 5,
        damage: '2к6+3',
        type: 'дробящий',
        more: 'дальнобойная, 25/50 фт, перезарядка 6',
      },
    ],
    note: 'Две атаки Кулаком за действие.',
  },
  {
    id: 'crocodile',
    name: 'Крокодил',
    cr: 0.5,
    ac: 12,
    speed: '20 фт, плавание 30 фт',
    attacks: [
      {
        name: 'Укус',
        bonus: 4,
        damage: '1к8+2',
        type: 'колющий',
        more: 'цель Среднего размера или меньше схвачена (Сл высвобождения 12) и опутана',
      },
    ],
    note: 'Задерживает дыхание на час.',
  },
  {
    id: 'brown-bear',
    name: 'Бурый медведь',
    cr: 1,
    ac: 11,
    speed: '40 фт, лазание 30 фт',
    attacks: [
      { name: 'Укус', bonus: 5, damage: '1к8+3', type: 'колющий' },
      {
        name: 'Коготь',
        bonus: 5,
        damage: '1к4+3',
        type: 'рубящий',
        more: 'цель Большого размера или меньше сбита с ног',
      },
    ],
    note: 'За действие — Укус и Коготь.',
  },
  {
    id: 'dire-wolf',
    name: 'Лютоволк',
    cr: 1,
    ac: 14,
    speed: '50 фт',
    attacks: [
      {
        name: 'Укус',
        bonus: 5,
        damage: '1к10+3',
        type: 'колющий',
        more: 'цель Большого размера или меньше сбита с ног',
      },
    ],
    note: 'Тактика стаи: преимущество на атаку, если рядом с целью ваш союзник.',
  },
  {
    id: 'giant-spider',
    name: 'Гигантский паук',
    cr: 1,
    ac: 14,
    speed: '30 фт, лазание 30 фт',
    attacks: [{ name: 'Укус', bonus: 5, damage: '1к8+3', type: 'колющий', more: '+2к6 ядом' }],
    note: 'Паутина (перезарядка 5–6): существо в 60 фт — спасбросок Ловкости Сл 13, провал — опутано, пока паутину не разрушат (КД 10, 5 хитов). Лазает по стенам, ходит по паутине.',
  },
];

const CR_WORDS: Readonly<Record<number, string>> = { 0: '0', 0.25: '1/4', 0.5: '1/2', 1: '1' };

/** The Druid's level on the sheet, or 0. */
const druidLevel = (sheet: Sheet): number =>
  sheet.classes.find((c) => c.classId === 'druid')?.level ?? 0;

/** The beasts a Druid of `at` level may become, by the Beast Shapes table. */
export function beastsAt(at: number): Beast[] {
  if (at < 2) return [];
  const most = at >= 8 ? 1 : at >= 4 ? 0.5 : 0.25;
  return BEASTS.filter((beast) => beast.cr <= most && (!beast.fly || at >= 8));
}

/** How many forms a Druid knows at once: four, six from the 4th level, eight from the 8th. */
export const formsKnown = (at: number): number => (at >= 8 ? 8 : at >= 4 ? 6 : at >= 2 ? 4 : 0);

const roll = (beast: Beast, label: string, formula: string, words: string, d20 = false) =>
  h`<button type="button" class="roll-pill${d20 ? '' : ' is-damage'}" data-p="roll" data-formula="${formula}" data-label="${beast.name}: ${label}"${d20 ? raw(' data-d20="1"') : raw('')}>${words}</button>`;

/** «Облики зверей» at the end of the Druid's features; nothing for another class. */
export function beastsPanel(sheet: Sheet): Html {
  const at = druidLevel(sheet);
  const list = beastsAt(at);
  if (!list.length) return raw('');
  return h`<div class="beast-forms" role="group" aria-labelledby="beast-forms-title"><h3 id="beast-forms-title">Облики зверей</h3>
    <p class="sheet-hint">«Дикий облик»: известно ${formsKnown(at)} ${plural(formsKnown(at), 'облик', 'облика', 'обликов')} из этих (опасность до ${CR_WORDS[at >= 8 ? 1 : at >= 4 ? 0.5 : 0.25] ?? ''}${at >= 8 ? ', можно летающего' : ', без полёта'}); один можно сменить после долгого отдыха. Хиты, Интеллект, Мудрость и Харизма — ваши; КД, скорость и атаки — зверя.</p>
    <div class="beast-list">${list.map(
      (beast) => h`<article class="beast" data-beast="${beast.id}">
        <h4>${beast.name} <small>опасность ${CR_WORDS[beast.cr] ?? ''}</small></h4>
        <p class="beast-line">КД ${beast.ac} · ${beast.speed}</p>
        ${beast.note ? h`<p>${beast.note}</p>` : ''}
        ${beast.attacks.map(
          (
            attack,
          ) => h`<div class="beast-attack"><span><b>${attack.name}</b> · ${attack.type}${attack.more ? h` · ${attack.more}` : ''}</span>
            <div class="spell-rolls">${roll(beast, `${attack.name}: атака`, `1к20+${String(attack.bonus)}`, `Атака +${String(attack.bonus)}`, true)}${/к/.test(attack.damage) ? roll(beast, `${attack.name}: урон`, attack.damage, `Урон ${attack.damage}`) : h`<span class="spell-save">Урон ${attack.damage}</span>`}</div></div>`,
        )}
      </article>`,
    )}</div></div>`;
}
