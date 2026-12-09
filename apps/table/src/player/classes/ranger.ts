import type { Sheet } from '../../data.ts';
import { abilityMod } from '../../sheet.ts';
import { signed } from '../../words.ts';
import type { Feature } from '../features.ts';

/**
 * The Ranger and the Hunter (offline Stage 1635, ADR 0105), from the SRD 5.2.1 class table, in
 * the card's words and with the hero's numbers. The spells and their slots are the sheet's
 * (`spells-more.ts`), the Extra Attack and the speed of Roving are in the sheet; the expertise of
 * Deft Explorer is in the build's skills. The Fighting Style and Weapon Mastery are left out, and
 * of the Hunter's choices the card takes the first of each.
 */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);
const plus = (dice: string, n: number): string =>
  n === 0 ? dice : `${dice}${signed(n).replace('−', '-')}`;

export function ranger(at: number, sheet: Sheet): Feature[] {
  const wis = Math.max(1, abilityMod(sheet, 'wis'));
  const mark = at >= 20 ? 'к10' : 'к6';
  const list: Feature[] = [
    {
      id: 'favored-enemy',
      name: sheet.plain ? 'Избранная цель' : 'Избранный враг',
      text: `«Метка охотника» всегда подготовлена, и столько раз до долгого отдыха её можно произнести без ячейки. Её урон — 1${mark}.${at >= 13 ? ' Урон не сбивает вашу концентрацию на ней.' : ''}${at >= 17 ? ' Атаки по отмеченной цели — с преимуществом.' : ''}`,
      uses: {
        max: byLevel(at, [
          [1, 2],
          [5, 3],
          [9, 4],
          [13, 5],
          [17, 6],
        ]),
        recharge: 'long',
      },
      action: { combat: true, label: 'Метка охотника', formula: `1${mark}` },
    },
  ];
  if (at >= 6)
    list.push({
      id: 'roving',
      name: 'Странствие',
      text: 'Без тяжёлого доспеха: скорость на 10 футов больше (уже в листе), и вы лазаете и плаваете с той же скоростью.',
    });
  if (at >= 10)
    list.push({
      id: 'tireless',
      name: 'Неутомимость',
      text: `Действие: получите 1к8 + ${String(wis)} временных хитов. И короткий отдых снимает один уровень истощения.`,
      uses: { max: wis, recharge: 'long' },
      action: { label: 'Неутомимость', formula: plus('1к8', wis) },
    });
  if (at >= 14)
    list.push({
      id: 'natures-veil',
      name: 'Покров природы',
      text: 'Бонусное действие: вы невидимы до конца своего следующего хода.',
      uses: { max: wis, recharge: 'long' },
    });
  if (at >= 18)
    list.push({
      id: 'feral-senses',
      name: 'Дикие чувства',
      text: 'Слепое зрение на 30 футов.',
    });
  return list;
}

/** The Hunter, from the third level. */
export function hunter(at: number): Feature[] {
  const list: Feature[] = [
    {
      id: 'hunters-lore',
      name: 'Знание охотника',
      text: 'Пока на существе ваша «Метка охотника», вы знаете его иммунитеты, сопротивления и уязвимости.',
    },
    {
      id: 'hunters-prey',
      name: 'Добыча охотника: убийца колоссов',
      text: `Раз в ход, попав оружием по существу, у которого не все хиты: ещё 1к8 урона.${at >= 11 ? ' А раз в ход урон «Метки охотника» достаётся и другому существу в 30 футах от цели.' : ''}`,
      action: { combat: true, label: 'Убийца колоссов', formula: '1к8' },
    },
  ];
  if (at >= 7)
    list.push({
      id: 'defensive-tactics',
      name: 'Оборонительная тактика: уход от толпы',
      text: 'Атаки по возможности по вам — с помехой.',
    });
  if (at >= 15)
    list.push({
      id: 'superior-hunters-defense',
      name: 'Превосходная защита охотника',
      text: 'Реакция, когда вы получаете урон: сопротивление этому урону и такому же виду урона до конца хода.',
    });
  return list;
}
