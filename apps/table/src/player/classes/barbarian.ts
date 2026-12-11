import type { Sheet } from '../../data.ts';
import { abilityMod, proficiency } from '../../sheet.ts';
import type { Feature } from '../features.ts';

/**
 * The Barbarian and the Path of the Berserker (offline Stage 1632, ADR 0105), from the SRD 5.2.1
 * class table, in the card's words and with the hero's numbers. Unarmored Defense, the Extra
 * Attack and Fast Movement are already in the sheet's armour class, attacks and speed; Weapon
 * Mastery and Ability Score Improvements are left out, as for every class.
 *
 * In a book without arms (`sheet.plain`) the rage is «Напор»: the rules are the same, the words
 * are the book's.
 */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);

interface Words {
  readonly rage: string;
  /** «в ярости» / «в напоре». */
  readonly raging: string;
  readonly reckless: string;
  readonly brutal: string;
  readonly relentless: string;
  readonly persistent: string;
  readonly frenzy: string;
  readonly mindless: string;
  readonly presence: string;
}

const CANON: Words = {
  rage: 'Ярость',
  raging: 'в ярости',
  reckless: 'Безрассудная атака',
  brutal: 'Жестокий удар',
  relentless: 'Неумолимая ярость',
  persistent: 'Непрерывная ярость',
  frenzy: 'Бешенство',
  mindless: 'Бездумная ярость',
  presence: 'Устрашающее присутствие',
};
const PLAIN: Words = {
  rage: 'Напор',
  raging: 'в напоре',
  reckless: 'Безоглядный удар',
  brutal: 'Сильный удар',
  relentless: 'Неумолимый напор',
  persistent: 'Долгий напор',
  frenzy: 'Разгон',
  mindless: 'Упрямая голова',
  presence: 'Веское слово',
};
const words = (sheet: Sheet): Words => (sheet.plain ? PLAIN : CANON);

/** What a rage adds to a Strength weapon's damage. */
export const rageDamage = (at: number): number =>
  byLevel(at, [
    [1, 2],
    [9, 3],
    [16, 4],
  ]);

export function barbarian(at: number, sheet: Sheet): Feature[] {
  const w = words(sheet);
  const list: Feature[] = [
    {
      id: 'rage',
      name: w.rage,
      text: `Бонусное действие. Пока длится: сопротивление дробящему, колющему и рубящему урону; +${String(rageDamage(at))} к урону оружием на Силе; преимущество на проверки и спасброски Силы; заклинания и концентрация недоступны. Длится до конца вашего следующего хода и продлевается атакой, спасброском, к которому вы принудили врага, или бонусным действием — до 10 минут. Тяжёлый доспех мешает.`,
      uses: {
        max: byLevel(at, [
          [1, 2],
          [3, 3],
          [6, 4],
          [12, 5],
          [17, 6],
        ]),
        recharge: 'short-one',
      },
    },
  ];
  if (at >= 2)
    list.push(
      {
        id: 'danger-sense',
        name: 'Чувство опасности',
        text: 'Преимущество на спасброски Ловкости, пока вы не недееспособны.',
      },
      {
        id: 'reckless-attack',
        name: w.reckless,
        text: 'С первой атакой в ход: преимущество на все ваши атаки на Силе в этот ход, но до вашего следующего хода атаки по вам — с преимуществом.',
      },
    );
  if (at >= 3)
    list.push({
      id: 'primal-knowledge',
      name: 'Первобытное знание',
      text: `Пока вы ${w.raging}: Акробатика, Запугивание, Внимательность, Скрытность и Выживание — проверки на Силе.`,
    });
  if (at >= 7)
    list.push(
      {
        id: 'feral-instinct',
        name: 'Дикий инстинкт',
        text: 'Преимущество на броски инициативы.',
      },
      {
        id: 'instinctive-pounce',
        name: 'Инстинктивный бросок',
        text: `Начиная «${w.rage}», переместитесь на половину скорости тем же бонусным действием.`,
      },
    );
  if (at >= 9) {
    const dice = at >= 17 ? '2к10' : '1к10';
    list.push({
      id: 'brutal-strike',
      name: w.brutal,
      text: `При «${w.reckless}» откажитесь от преимущества на одну атаку на Силе: попали — ещё ${dice} урона и ${at >= 17 ? 'два эффекта' : 'эффект'} на выбор. Силовой удар: цель отлетает на 15 футов, вы можете пройти следом без атак по возможности. Подсечка: скорость цели −15 футов до вашего следующего хода.${at >= 13 ? ' Ошеломляющий удар: помеха на следующий спасбросок цели, и она не делает атак по возможности. Раскалывающий удар: следующая атака другого существа по цели — с бонусом +5.' : ''}`,
      action: { combat: true, label: w.brutal, formula: dice },
    });
  }
  if (at >= 11)
    list.push({
      id: 'relentless-rage',
      name: w.relentless,
      text: `Упали до 0 хитов, пока вы ${w.raging}, и не погибли сразу: спасбросок Телосложения Сл 10 — и у вас ${String(at * 2)} хитов. Каждый следующий раз Сл выше на 5; после отдыха снова 10.`,
    });
  if (at >= 15)
    list.push({
      id: 'persistent-rage',
      name: w.persistent,
      text: `Бросая инициативу, верните все использования «${w.rage}». И она длится 10 минут без продления.`,
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 18)
    list.push({
      id: 'indomitable-might',
      name: 'Неукротимая мощь',
      text: `Проверка или спасбросок Силы вышли меньше вашей Силы (${String(sheet.abilities.str)}) — берите ${String(sheet.abilities.str)}.`,
    });
  return list;
}

/** The Path of the Berserker, from the third level. */
export function berserker(at: number, sheet: Sheet): Feature[] {
  const w = words(sheet);
  const dice = `${String(rageDamage(at))}к6`;
  const list: Feature[] = [
    {
      id: 'frenzy',
      name: w.frenzy,
      text: `Пока вы ${w.raging} и бьёте «${w.reckless}»: первая попавшая в ход атака на Силе наносит ещё ${dice} урона того же вида.`,
      action: { combat: true, label: w.frenzy, formula: dice },
    },
  ];
  if (at >= 6)
    list.push({
      id: 'mindless-rage',
      name: w.mindless,
      text: `Пока вы ${w.raging}, вас нельзя очаровать и испугать; уже наложенные очарование и испуг на это время отступают.`,
    });
  if (at >= 10)
    list.push({
      id: 'retaliation',
      name: 'Ответный удар',
      text: 'Реакция: существо в 5 футах нанесло вам урон — сделайте по нему рукопашную атаку.',
    });
  if (at >= 14)
    list.push({
      id: 'intimidating-presence',
      name: w.presence,
      text: `Бонусное действие: существа по вашему выбору в 30 футах делают спасбросок Мудрости Сл ${String(8 + abilityMod(sheet, 'str') + proficiency(sheet))}; провал — испуганы на минуту, в конце каждого своего хода пробуют снова. Повтор до долгого отдыха — за использование «${w.rage}».`,
      uses: { max: 1, recharge: 'long' },
    });
  return list;
}
