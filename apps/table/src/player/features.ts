import type { Sheet } from '../data.ts';
import { abilityMod, proficiency, spellPower } from '../sheet.ts';
import { FEATS } from '../rises.ts';
import { signed } from '../words.ts';
import { barbarian } from './classes/barbarian.ts';
import { bard } from './classes/bard.ts';
import { druid } from './classes/druid.ts';
import { monk } from './classes/monk.ts';
import { paladin } from './classes/paladin.ts';
import { ranger } from './classes/ranger.ts';
import { sorcerer } from './classes/sorcerer.ts';
import { warlock } from './classes/warlock.ts';
import { subclassFeatures } from './subclass.ts';

/**
 * The class features a player uses at the table (offline Stage 1350), from the SRD 5.2.1 class
 * tables, at the hero's level: the feature's Russian name, what it does in a line with the hero's
 * own numbers, its uses and the rest that gives them back, and a roll where it has one. Features
 * a sheet already counts (Extra Attack, Expertise), a choice the sheet does not record (Fighting
 * Style, Weapon Mastery, Divine Order) is left out; the feats a hero chose follow (ADR 0123). The subclass's
 * features follow the class's from the 3rd level (`subclass.ts`, offline Stage 1410).
 * The library's first heroes were Fighters, Rogues, Clerics and Wizards; each class added since
 * has its own file under `classes/` (offline Stage 1632 on). A class the card does not know shows
 * none.
 */
export type Recharge = 'short-one' | 'short-all' | 'long';

export interface Feature {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly uses?: { readonly max: number; readonly recharge: Recharge };
  /** The subclass a feature comes from (offline Stage 1410); none for the class's own. */
  readonly from?: string;
  /** A roll from the feature: `heals` puts its total on the hit points, `spends` uses a feature. */
  readonly action?: {
    readonly label: string;
    readonly formula: string;
    readonly heals?: boolean;
    readonly combat?: true;
    readonly spends?: string;
  };
}

/** The count at a level from steps [[from level, count], …]. */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);

/** A formula with its modifier in the roll's own words: `1к8+3`, `1к8-1`, `1к8`. */
const plus = (dice: string, n: number): string =>
  n === 0 ? dice : `${dice}${signed(n).replace('−', '-')}`;

function fighter(at: number): Feature[] {
  return [
    {
      id: 'second-wind',
      name: 'Второе дыхание',
      text: `Бонусное действие: восстановите 1к10 + ${String(at)} хитов.${at >= 5 ? ' И переместитесь на половину скорости, не провоцируя атак (Тактическое перемещение).' : ''}`,
      uses: {
        max: byLevel(at, [
          [1, 2],
          [4, 3],
          [10, 4],
        ]),
        recharge: 'short-one',
      },
      action: {
        label: 'Второе дыхание',
        formula: plus('1к10', at),
        heals: true,
        spends: 'second-wind',
      },
    },
    ...(at >= 2
      ? [
          {
            id: 'tactical-mind',
            name: 'Тактическое мышление',
            text: 'Провалили проверку характеристики — прибавьте 1к10. Помогло — отметьте использование Второго дыхания; не помогло — оно не тратится.',
            action: { label: 'Тактическое мышление', formula: '1к10' },
          },
          {
            id: 'action-surge',
            name: 'Всплеск действий',
            text: 'После своего действия — ещё одно действие в этот ход, кроме «Магии». Не больше раза за ход.',
            uses: {
              max: byLevel(at, [
                [2, 1],
                [17, 2],
              ]),
              recharge: 'short-all' as const,
            },
          },
        ]
      : []),
    ...(at >= 9
      ? [
          {
            id: 'indomitable',
            name: 'Упорный',
            text: `Провалили спасбросок — перебросьте его с бонусом +${String(at)}; действует новый результат.`,
            uses: {
              max: byLevel(at, [
                [9, 1],
                [13, 2],
                [17, 3],
              ]),
              recharge: 'long' as const,
            },
          },
          {
            id: 'tactical-master',
            name: 'Мастер тактики',
            text: 'Атакуя оружием, можно заменить его приём на Толчок, Ослабление или Замедление.',
          },
        ]
      : []),
    ...(at >= 13
      ? [
          {
            id: 'studied-attacks',
            name: 'Выверенные атаки',
            text: 'Промахнулись по существу — следующая ваша атака по нему до конца вашего следующего хода с преимуществом.',
          },
        ]
      : []),
  ];
}

function rogue(at: number, sheet: Sheet): Feature[] {
  const dice = Math.ceil(at / 2);
  const dc = 8 + abilityMod(sheet, 'dex') + proficiency(sheet);
  const list: Feature[] = [
    {
      id: 'sneak-attack',
      name: 'Скрытая атака',
      text: `Раз в ход: +${String(dice)}к6 урона при попадании фехтовальным или дальнобойным оружием, если у вас преимущество или рядом с целью ваш союзник, а помехи нет.`,
      action: { label: 'Скрытая атака', combat: true, formula: `${String(dice)}к6` },
    },
  ];
  if (at >= 2)
    list.push({
      id: 'cunning-action',
      name: 'Хитрое действие',
      text: 'Бонусным действием: Рывок, Отход или Засада.',
    });
  if (at >= 3)
    list.push({
      id: 'steady-aim',
      name: 'Точное прицеливание',
      text: 'Бонусное действие, если вы ещё не двигались в этот ход: преимущество на следующую атаку в этом ходу; скорость 0 до конца хода.',
    });
  if (at >= 5)
    list.push(
      {
        id: 'cunning-strike',
        name: at >= 11 ? 'Коварный удар (два эффекта)' : 'Коварный удар',
        text: `Попав Скрытой атакой, можно отдать её кости за эффект: Яд (1к6) — спасбросок Телосложения, иначе Отравлен на минуту; Подсечка (1к6) — Ловкости, иначе Сбит с ног; Отход (1к6) — отойти на половину скорости без провоцированных атак. Сл ${String(dc)}.${at >= 14 ? ' Ещё Ошеломление (2к6), Обморок (3к6), Ослепление (3к6).' : ''}`,
      },
      {
        id: 'uncanny-dodge',
        name: 'Невероятное уклонение',
        text: 'Реакция: атакующий, которого вы видите, попал по вам — урон от этой атаки вдвое меньше.',
      },
    );
  if (at >= 7)
    list.push(
      {
        id: 'evasion',
        name: 'Увёртливость',
        text: 'Спасбросок Ловкости на половину урона: успех — урона нет, провал — половина.',
      },
      {
        id: 'reliable-talent',
        name: 'Надёжный талант',
        text: 'В проверке навыка, которым вы владеете, 9 и меньше на к20 считается за 10.',
      },
    );
  if (at >= 15)
    list.push({
      id: 'slippery-mind',
      name: 'Изворотливый ум',
      text: 'Вы владеете спасбросками Мудрости и Харизмы.',
    });
  if (at >= 18)
    list.push({
      id: 'elusive',
      name: 'Неуловимый',
      text: 'Пока вы не Недееспособны, атаки по вам не получают преимущества.',
    });
  if (at >= 20)
    list.push({
      id: 'stroke-of-luck',
      name: 'Удача',
      text: 'Провалили проверку к20 — считайте, что выпало 20.',
      uses: { max: 1, recharge: 'short-all' },
    });
  return list;
}

function cleric(at: number, sheet: Sheet): Feature[] {
  if (at < 2) return [];
  const wis = abilityMod(sheet, 'wis');
  const dc = spellPower(sheet)?.dc ?? 8 + wis + proficiency(sheet);
  const spark = byLevel(at, [
    [2, 1],
    [7, 2],
    [13, 3],
    [18, 4],
  ]);
  const sear = Math.max(1, wis);
  const list: Feature[] = [
    {
      id: 'channel-divinity',
      name: 'Божественный канал',
      text: 'Божественная искра или Изгнание нежити: каждое тратит одно использование.',
      uses: {
        max: byLevel(at, [
          [2, 2],
          [6, 3],
          [18, 4],
        ]),
        recharge: 'short-one',
      },
    },
    {
      id: 'divine-spark',
      name: 'Божественная искра',
      text: `Действие «Магия»: существо в 30 футах восстанавливает ${plus(`${String(spark)}к8`, wis)} хитов или получает столько урона излучением либо некротической энергией (спасбросок Телосложения, Сл ${String(dc)}: успех — половина).`,
      action: {
        label: 'Божественная искра',
        combat: true,
        formula: plus(`${String(spark)}к8`, wis),
        spends: 'channel-divinity',
      },
    },
    {
      id: 'turn-undead',
      name: 'Изгнание нежити',
      text: `Действие «Магия»: вся нежить в 30 футах — спасбросок Мудрости, Сл ${String(dc)}; провал — Испугана и Недееспособна на минуту или пока не получит урон.${at >= 5 ? ` Провалившие получают ${String(sear)}к8 урона излучением (Испепеление нежити).` : ''}`,
      ...(at >= 5
        ? {
            action: {
              label: 'Испепеление нежити',
              combat: true as const,
              formula: `${String(sear)}к8`,
              spends: 'channel-divinity',
            },
          }
        : {}),
    },
  ];
  if (at >= 7)
    list.push({
      id: 'blessed-strikes',
      name: at >= 14 ? 'Улучшенные благословенные удары' : 'Благословенные удары',
      text: `Божественный удар: раз в ход +${at >= 14 ? '2' : '1'}к8 урона излучением или некротической энергией при попадании оружием. Или Мощное колдовство: +${String(Math.max(0, wis))} к урону заговора жреца — как вы выбрали.`,
    });
  if (at >= 10)
    list.push({
      id: 'divine-intervention',
      name: at >= 20 ? 'Высшее божественное вмешательство' : 'Божественное вмешательство',
      text: `Действие «Магия»: сотворите без ячейки и материальных компонентов заклинание жреца до 5-го круга со временем «действие».${at >= 20 ? ' Можно и «Исполнение желаний»; после него вмешательство недоступно 2к4 долгих отдыха.' : ''}`,
      uses: { max: 1, recharge: 'long' },
    });
  return list;
}

function wizard(at: number): Feature[] {
  const list: Feature[] = [
    {
      id: 'arcane-recovery',
      name: 'Магическое восстановление',
      text: `Раз в день, в конце короткого отдыха: верните потраченные ячейки суммой до ${String(Math.ceil(at / 2))} кругов, не выше 5-го, — снимите их отметки в «Заклинаниях».`,
      uses: { max: 1, recharge: 'long' },
    },
    {
      id: 'ritual-adept',
      name: 'Знаток ритуалов',
      text: 'Заклинание-ритуал из вашей книги можно сотворить ритуалом без подготовки (на 10 минут дольше).',
    },
  ];
  if (at >= 5)
    list.push({
      id: 'memorize-spell',
      name: 'Запоминание заклинания',
      text: 'После короткого отдыха можно заменить одно подготовленное заклинание другим из книги.',
    });
  if (at >= 18)
    list.push({
      id: 'spell-mastery',
      name: 'Мастерство заклинаний',
      text: 'Одно заклинание 1-го и одно 2-го круга из книги — по желанию, без ячейки.',
    });
  if (at >= 20)
    list.push({
      id: 'signature-spells',
      name: 'Фирменные заклинания',
      text: 'Два заклинания 3-го круга подготовлены всегда; каждое — раз без ячейки между отдыхами.',
      uses: { max: 2, recharge: 'short-all' },
    });
  return list;
}

/** The features of the sheet's classes at their levels, in the class table's order. */
export function featuresAt(sheet: Sheet): Feature[] {
  return sheet.classes
    .flatMap(({ classId, level }) => {
      const own = (() => {
        switch (classId) {
          case 'fighter':
            return fighter(level);
          case 'rogue':
            return rogue(level, sheet);
          case 'cleric':
            return cleric(level, sheet);
          case 'wizard':
            return wizard(level);
          case 'barbarian':
            return barbarian(level, sheet);
          case 'monk':
            return monk(level, sheet);
          case 'paladin':
            return paladin(level, sheet);
          case 'ranger':
            return ranger(level, sheet);
          case 'bard':
            return bard(level, sheet);
          case 'druid':
            return druid(level, sheet);
          case 'sorcerer':
            return sorcerer(level, sheet);
          case 'warlock':
            return warlock(level);
          default:
            return [];
        }
      })();
      return [...own, ...subclassFeatures(classId, level, sheet)];
    })
    .concat(featsOf(sheet));
}

/** The feats the hero chose, after what the class gives. */
const featsOf = (sheet: Sheet): Feature[] =>
  [...new Set(sheet.feats ?? [])].map((id) => ({ id: `feat-${id}`, ...FEATS[id], from: 'черта' }));

/** What a rest gives back, in words for the feature's line. */
export const RECHARGE: Readonly<Record<Recharge, string>> = {
  'short-one': 'короткий отдых: одно, долгий: все',
  'short-all': 'возвращаются после любого отдыха',
  long: 'возвращается после долгого отдыха',
};
