import type { Sheet } from '../../data.ts';
import { abilityMod, proficiency } from '../../sheet.ts';
import { plural } from '../../words.ts';
import type { Feature } from '../features.ts';

/**
 * The Warlock and the Fiend Patron (offline Stage 1639, ADR 0105), from the SRD 5.2.1 class
 * table, in the card's words and with the hero's numbers. The Pact Magic's slots are the sheet's
 * (`levels.ts`): all of one circle, back after a Short Rest (`hero-state.ts`). The Eldritch
 * Invocations are a player's choice; the card takes one for each the table gives, in the order
 * below, and counts the Agonizing Blast in the blast's roll (`agonizingBlast`).
 */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);

const levelOf = (sheet: Sheet): number =>
  sheet.classes.find((c) => c.classId === 'warlock')?.level ?? 0;

/** The Agonizing Blast, from the second level: Charisma beside each beam's damage. */
export const agonizingBlast = (sheet: Sheet, spell: string): number =>
  spell === 'eldritch-blast' && levelOf(sheet) >= 2 ? Math.max(0, abilityMod(sheet, 'cha')) : 0;

/** The invocations the card takes, each from the level the class's table gives one more at. */
const INVOCATIONS: readonly (readonly [number, string])[] = [
  [1, 'Мистический разум — преимущество на спасброски Телосложения ради концентрации'],
  [
    2,
    'Мучительный взрыв — Харизма к урону каждого луча «Мистического заряда», в броске уже учтена',
  ],
  [
    2,
    'Отталкивающий взрыв — попав «Мистическим зарядом», отбросьте существо не крупнее Большого на 10 футов',
  ],
  [5, 'Дьявольское зрение — вы видите в темноте, и в магической, на 120 футов'],
  [5, 'Исчадная живучесть — «Ложная жизнь» на себя без ячейки: 12 временных хитов'],
  [7, 'Туманные видения — «Безмолвный образ» без ячейки'],
  [9, 'Восходящий шаг — «Левитация» на себя без ячейки'],
  [12, 'Видения далёких миров — «Магический глаз» без ячейки'],
  [15, 'Ведьмин взор — истинное зрение на 30 футов'],
  [18, 'Шёпоты могилы — «Разговор с мёртвыми» без ячейки'],
];

const names = (sheet: Sheet) =>
  sheet.plain
    ? { blessing: 'Благословение покровителя', luck: 'Удача покровителя', hurl: 'Изгнание' }
    : {
        blessing: 'Благословение Тёмного',
        luck: 'Удача Тёмного',
        hurl: 'Бросок сквозь Преисподнюю',
      };

export function warlock(at: number): Feature[] {
  const slots = at === 1 ? 1 : at < 11 ? 2 : at < 17 ? 3 : 4;
  const circle = Math.min(5, Math.ceil(at / 2));
  const list: Feature[] = [
    {
      id: 'eldritch-invocations',
      name: 'Таинственные воззвания',
      text: `${INVOCATIONS.filter(([from]) => at >= from)
        .map(([, line]) => line)
        .join('. ')}.`,
    },
    {
      id: 'pact-magic',
      name: 'Магия договора',
      text: `${String(slots)} ${slots === 1 ? 'ячейка' : 'ячейки'} договора, ${String(circle)}-го круга: любое ваше заклинание творится такой ячейкой и усиливается до её круга. Возвращаются после короткого и после долгого отдыха.`,
    },
  ];
  if (at >= 2)
    list.push({
      id: 'magical-cunning',
      name: at >= 20 ? 'Мистический мастер' : 'Магическая хитрость',
      text: `Обряд на минуту: верните ${at >= 20 ? 'все ячейки договора' : `${String(Math.ceil(slots / 2))} из потраченных ячеек договора`}.`,
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 9)
    list.push({
      id: 'contact-patron',
      name: 'Связь с покровителем',
      text: '«Связь с иным миром» всегда подготовлена. Раз до долгого отдыха — без ячейки, и её спасбросок вы проходите сами собой.',
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 11) {
    const top = at >= 17 ? 9 : at >= 15 ? 8 : at >= 13 ? 7 : 6;
    list.push({
      id: 'mystic-arcanum',
      name: 'Таинственный арканум',
      text: `По одному заклинанию колдуна ${top === 6 ? '6-го круга' : `каждого круга с 6-го по ${String(top)}-й`}: каждое — раз до долгого отдыха, без ячейки.`,
      uses: {
        max: byLevel(at, [
          [11, 1],
          [13, 2],
          [15, 3],
          [17, 4],
        ]),
        recharge: 'long',
      },
    });
  }
  return list;
}

/** The Fiend Patron, from the third level. */
export function fiend(at: number, sheet: Sheet): Feature[] {
  const cha = Math.max(1, abilityMod(sheet, 'cha'));
  const dc = 8 + abilityMod(sheet, 'cha') + proficiency(sheet);
  const n = names(sheet);
  const list: Feature[] = [
    {
      id: 'dark-ones-blessing',
      name: n.blessing,
      text: `Вы опустили врага до 0 хитов — или это сделал кто-то в 10 футах от вас — и получаете ${String(cha + at)} ${plural(cha + at, 'временный хит', 'временных хита', 'временных хитов')}.`,
    },
    {
      id: 'fiend-spells',
      name: 'Заклинания покровителя',
      text: `Всегда подготовлены: «Огненные ладони», «Приказ», «Палящий луч», «Внушение»${at >= 5 ? ', «Огненный шар», «Зловонное облако»' : ''}.`,
    },
  ];
  if (at >= 6)
    list.push({
      id: 'dark-ones-own-luck',
      name: n.luck,
      text: 'Бросив проверку характеристики или спасбросок, прибавьте 1к10 — увидев к20, но до исхода. Раз на бросок.',
      uses: { max: cha, recharge: 'long' },
      action: { label: n.luck, formula: '1к10', spends: 'dark-ones-own-luck' },
    });
  if (at >= 10)
    list.push({
      id: 'fiendish-resilience',
      name: 'Стойкость покровителя',
      text: 'После короткого или долгого отдыха выберите вид урона, кроме силового поля: у вас сопротивление ему до следующего выбора.',
    });
  if (at >= 14)
    list.push({
      id: 'hurl-through-hell',
      name: n.hurl,
      text: `Раз в ход, попав атакой: цель делает спасбросок Харизмы Сл ${String(dc)} и при провале исчезает до конца вашего следующего хода; вернувшись, получает 8к10 урона психической энергией, если она не исчадие. Повтор до долгого отдыха — ячейкой договора.`,
      uses: { max: 1, recharge: 'long' },
      action: { combat: true, label: n.hurl, formula: '8к10' },
    });
  return list;
}
