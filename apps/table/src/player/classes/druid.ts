import type { Sheet } from '../../data.ts';
import { abilityMod, proficiency } from '../../sheet.ts';
import { plural } from '../../words.ts';
import type { Feature } from '../features.ts';

/**
 * The Druid and the Circle of the Land (offline Stage 1637, ADR 0105), from the SRD 5.2.1 class
 * table, in the card's words and with the hero's numbers. The spells and their slots are the
 * sheet's (`spells-more.ts`). The Primal Order is a choice and is left out; of the Elemental
 * Fury's two the card takes Potent Spellcasting, and counts it in a cantrip's roll
 * (`potentSpellcasting`); of the Circle's four lands it takes the temperate one.
 */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);

/** Potent Spellcasting, from the seventh level: Wisdom beside a cantrip's damage. */
export function potentSpellcasting(sheet: Sheet): number {
  const at = sheet.classes.find((c) => c.classId === 'druid')?.level ?? 0;
  return at >= 7 ? Math.max(0, abilityMod(sheet, 'wis')) : 0;
}

export function druid(at: number, sheet: Sheet): Feature[] {
  const wis = Math.max(0, abilityMod(sheet, 'wis'));
  const list: Feature[] = [
    {
      id: 'druidic',
      name: 'Друидический язык',
      text: 'Вы знаете тайный язык друидов и оставляете на нём знаки, которые чужой не заметит. «Разговор с животными» всегда подготовлен.',
    },
  ];
  if (at >= 2) {
    const beast = at >= 8 ? '1, можно летающего' : at >= 4 ? '1/2, без полёта' : '1/4, без полёта';
    list.push(
      {
        id: 'wild-shape',
        name: 'Дикий облик',
        text: `Бонусное действие: примите облик знакомого вам зверя — опасность до ${beast} — на ${String(Math.max(1, Math.floor(at / 2)))} ч. Вы получаете ${String(at)} ${plural(at, 'временный хит', 'временных хита', 'временных хитов')}. Хиты, Интеллект, Мудрость и Харизма остаются вашими, остальное — зверя; в облике не колдуют${at >= 18 ? ' — кроме вас (Звериные заклинания: без расходуемых и дорогих компонентов)' : ''}, но концентрация сохраняется.${at >= 5 ? ' Раз в ход, когда использований нет, потратьте ячейку заклинания и получите одно (Дикое возрождение).' : ''}`,
        uses: {
          max: byLevel(at, [
            [2, 2],
            [6, 3],
            [17, 4],
          ]),
          recharge: 'short-one',
        },
      },
      {
        id: 'wild-companion',
        name: 'Дикий спутник',
        text: 'Действие «Магия»: потратьте ячейку заклинания или «Дикий облик» и сотворите «Поиск фамильяра» без компонентов. Фамильяр — фея; после долгого отдыха он исчезает.',
      },
    );
  }
  if (at >= 5)
    list.push({
      id: 'wild-resurgence',
      name: 'Дикое возрождение',
      text: 'Раз до долгого отдыха потратьте использование «Дикого облика» и получите ячейку 1-го круга.',
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 7)
    list.push({
      id: 'elemental-fury',
      name: at >= 15 ? 'Улучшенная ярость стихий' : 'Ярость стихий',
      text: `Мощное колдовство: +${String(wis)} к урону заговоров друида — в бросках карточки уже учтено.${at >= 15 ? ' Заговор с дальностью от 10 футов бьёт на 300 футов дальше.' : ''}`,
    });
  if (at >= 20)
    list.push({
      id: 'archdruid',
      name: 'Архидруид',
      text: 'Бросая инициативу без использований «Дикого облика», вы получаете одно. Раз до долгого отдыха превратите использования в ячейку: два круга за каждое. Вы стареете вдесятеро медленнее.',
      uses: { max: 1, recharge: 'long' },
    });
  return list;
}

/** The Circle of the Land, from the third level: the temperate land's. */
export function land(at: number, sheet: Sheet): Feature[] {
  const dc = 8 + abilityMod(sheet, 'wis') + proficiency(sheet);
  const dice = `${String(at >= 14 ? 4 : at >= 10 ? 3 : 2)}к6`;
  const list: Feature[] = [
    {
      id: 'circle-spells',
      name: 'Заклинания круга',
      text: `После долгого отдыха выберите край — засушливый, полярный, умеренный или тропический: его заклинания подготовлены всегда. На карточке умеренный край: «Туманный шаг», «Усыпление», «Электрошок»${at >= 5 ? ', «Молния»' : ''}.`,
    },
    {
      id: 'lands-aid',
      name: 'Помощь земли',
      text: `Действие «Магия», тратит «Дикий облик»: сфера радиусом 10 футов в 60 футах от вас. Существа в ней, кого вы выберете, — спасбросок Телосложения Сл ${String(dc)}: ${dice} некротического урона, при успехе половина. Одно существо в сфере по вашему выбору восстанавливает ${dice} хитов.`,
      action: { combat: true, label: 'Помощь земли', formula: dice, spends: 'wild-shape' },
    },
  ];
  if (at >= 6)
    list.push({
      id: 'natural-recovery',
      name: 'Естественное восстановление',
      text: `Раз до долгого отдыха сотворите заклинание круга без ячейки. И раз до долгого отдыха на коротком отдыхе верните ячейки общим кругом до ${String(Math.ceil(at / 2))}, не выше 5-го круга каждая.`,
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 10)
    list.push({
      id: 'natures-ward',
      name: 'Защита природы',
      text: 'Иммунитет к отравлению и сопротивление урону вашего края: у умеренного это электричество.',
    });
  if (at >= 14)
    list.push({
      id: 'natures-sanctuary',
      name: 'Святилище природы',
      text: 'Действие «Магия», тратит «Дикий облик»: на минуту призрачные деревья и лозы в кубе со стороной 15 футов в 120 футах. Вы и союзники в кубе — под укрытием наполовину, и союзники получают сопротивление вашей «Защиты природы». Бонусным действием куб сдвигается на 60 футов.',
    });
  return list;
}
