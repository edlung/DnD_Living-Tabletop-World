import type { Sheet } from '../../data.ts';
import { abilityMod, proficiency } from '../../sheet.ts';
import { signed } from '../../words.ts';
import type { Feature } from '../features.ts';

/**
 * The Monk and the Warrior of the Open Hand (offline Stage 1633, ADR 0105), from the SRD 5.2.1
 * class table, in the card's words and with the hero's numbers. The Martial Arts die is in the
 * hero's attacks (`sheet.ts` `weaponRoll`), Unarmored Defense in the armour class, Unarmored
 * Movement in the speed, the Extra Attack in the attacks.
 */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);
const plus = (dice: string, n: number): string =>
  n === 0 ? dice : `${dice}${signed(n).replace('−', '-')}`;

/** The Martial Arts die's sides at a level: к6, к8 from the fifth, к10 from the eleventh, к12 from the seventeenth. */
export const martialDie = (at: number): number =>
  byLevel(at, [
    [1, 6],
    [5, 8],
    [11, 10],
    [17, 12],
  ]);

const dc = (sheet: Sheet): number => 8 + abilityMod(sheet, 'wis') + proficiency(sheet);

export function monk(at: number, sheet: Sheet): Feature[] {
  const die = `1к${String(martialDie(at))}`;
  const dex = abilityMod(sheet, 'dex');
  const list: Feature[] = [
    {
      id: 'martial-arts',
      name: 'Боевые искусства',
      text: `Безоружные удары и оружие монаха бьют на Ловкости костью ${die}. Атаковали в свой ход — бонусным действием ещё один безоружный удар. Вместо урона удар может схватить или толкнуть цель (спасбросок Силы или Ловкости Сл ${String(dc(sheet))}).`,
    },
  ];
  if (at >= 2)
    list.push(
      {
        id: 'focus',
        name: 'Очки сосредоточения',
        text: `Шквал ударов (1 очко): бонусным действием ${at >= 10 ? 'три' : 'два'} безоружных удара. Терпеливая оборона: Отход бонусным действием; за 1 очко — Отход и Уклонение${at >= 10 ? ` и 2к${String(martialDie(at))} временных хитов` : ''}. Поступь ветра: Рывок бонусным действием; за 1 очко — Отход и Рывок, прыжок вдвое дальше.`,
        uses: { max: at, recharge: 'short-all' },
      },
      {
        id: 'uncanny-metabolism',
        name: 'Необычный метаболизм',
        text: `Бросая инициативу: верните все очки сосредоточения и восстановите ${die} + ${String(at)} хитов.`,
        uses: { max: 1, recharge: 'long' },
        action: {
          label: 'Необычный метаболизм',
          formula: plus(die, at),
          heals: true,
          spends: 'uncanny-metabolism',
        },
      },
    );
  if (at >= 3)
    list.push({
      id: 'deflect-attacks',
      name: at >= 13 ? 'Отражение энергии' : 'Отражение атак',
      text: `Реакция: попавшая по вам атака${at >= 13 ? ' с любым уроном' : ' с дробящим, колющим или рубящим уроном'} — уменьшите урон на 1к10 + ${String(dex + at)}. Сняли весь — за 1 очко верните его: цель в 5 футах (в 60 — для дальнобойной атаки) делает спасбросок Ловкости Сл ${String(dc(sheet))} или получает 2к${String(martialDie(at))} + ${String(dex)} урона.`,
      action: { label: 'Отражение атак', formula: plus('1к10', dex + at) },
    });
  if (at >= 4)
    list.push({
      id: 'slow-fall',
      name: 'Медленное падение',
      text: `Реакция: уменьшите урон от падения на ${String(at * 5)}.`,
    });
  if (at >= 5)
    list.push({
      id: 'stunning-strike',
      name: 'Ошеломляющий удар',
      text: `Раз в ход, попав безоружным ударом или оружием монаха (1 очко): спасбросок Телосложения Сл ${String(dc(sheet))}. Провал — цель ошеломлена до начала вашего следующего хода. Успех — её скорость вдвое меньше, а следующая атака по ней — с преимуществом.`,
    });
  if (at >= 6)
    list.push({
      id: 'empowered-strikes',
      name: 'Усиленные удары',
      text: 'Безоружный удар может наносить силовой урон вместо обычного.',
    });
  if (at >= 7)
    list.push({
      id: 'evasion',
      name: 'Увёртливость',
      text: 'Спасбросок Ловкости от эффекта с половиной урона при успехе: успех — урона нет, провал — половина. Не работает, пока вы недееспособны.',
    });
  if (at >= 9)
    list.push({
      id: 'acrobatic-movement',
      name: 'Акробатическое движение',
      text: 'Без доспеха и щита в свой ход бегите по стенам и по воде не падая.',
    });
  if (at >= 10)
    list.push({
      id: 'self-restoration',
      name: 'Самовосстановление',
      text: 'В конце каждого своего хода снимите с себя очарование, испуг или отравление. Без еды и питья истощение не копится.',
    });
  if (at >= 14)
    list.push({
      id: 'disciplined-survivor',
      name: 'Дисциплина выжившего',
      text: 'Вы владеете всеми спасбросками. Провалили спасбросок — за 1 очко перебросьте его; действует новый результат.',
    });
  if (at >= 15)
    list.push({
      id: 'perfect-focus',
      name: 'Совершенное сосредоточение',
      text: 'Бросая инициативу с 3 очками или меньше (и без «Необычного метаболизма»): у вас 4 очка.',
    });
  if (at >= 18)
    list.push({
      id: 'superior-defense',
      name: 'Превосходная оборона',
      text: 'В начале своего хода (3 очка): сопротивление всему урону, кроме силового, на минуту или до недееспособности.',
    });
  return list;
}

/** The Warrior of the Open Hand, from the third level. */
export function openHand(at: number, sheet: Sheet): Feature[] {
  const wis = Math.max(1, abilityMod(sheet, 'wis'));
  const list: Feature[] = [
    {
      id: 'open-hand-technique',
      name: 'Техника открытой ладони',
      text: `Попав ударом «Шквала ударов», выберите одно. Сбить с толку: цель не делает атак по возможности до начала своего следующего хода. Толкнуть: спасбросок Силы Сл ${String(dc(sheet))} или её отбрасывает на 15 футов. Опрокинуть: спасбросок Ловкости Сл ${String(dc(sheet))} или она сбита с ног.`,
    },
  ];
  if (at >= 6)
    list.push({
      id: 'wholeness-of-body',
      name: 'Цельность тела',
      text: `Бонусное действие: восстановите 1к${String(martialDie(at))} + ${String(wis)} хитов.`,
      uses: { max: wis, recharge: 'long' },
      action: {
        label: 'Цельность тела',
        formula: plus(`1к${String(martialDie(at))}`, wis),
        heals: true,
        spends: 'wholeness-of-body',
      },
    });
  if (at >= 11)
    list.push({
      id: 'fleet-step',
      name: 'Быстрый шаг',
      text: 'Совершив бонусное действие, кроме «Поступи ветра», сразу используйте «Поступь ветра».',
    });
  if (at >= 17)
    list.push({
      id: 'quivering-palm',
      name: sheet.plain ? 'Отложенный приём' : 'Дрожащая ладонь',
      text: `Попав безоружным ударом (4 очка): вы запускаете в цели колебания на ${String(at)} дней. Потом действием или одной атакой завершите их: спасбросок Телосложения Сл ${String(dc(sheet))}; провал — 10к12 силового урона, успех — половина.`,
      action: {
        combat: true,
        label: sheet.plain ? 'Отложенный приём' : 'Дрожащая ладонь',
        formula: '10к12',
      },
    });
  return list;
}
