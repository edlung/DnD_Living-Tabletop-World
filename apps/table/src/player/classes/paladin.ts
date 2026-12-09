import type { Sheet } from '../../data.ts';
import { abilityMod, proficiency } from '../../sheet.ts';
import type { Feature } from '../features.ts';

/**
 * The Paladin and the Oath of Devotion (offline Stage 1634, ADR 0105), from the SRD 5.2.1 class
 * table, in the card's words and with the hero's numbers. The spells and their slots are the
 * sheet's (`spells-more.ts`), the Extra Attack is in the attacks; the Fighting Style and Weapon
 * Mastery are left out, as every class's choices are.
 */
const byLevel = (at: number, steps: readonly (readonly [number, number])[]): number =>
  steps.reduce((count, [from, value]) => (at >= from ? value : count), 0);

const names = (sheet: Sheet) =>
  sheet.plain
    ? { smite: 'Решающий удар', abjure: 'Осадить' }
    : { smite: 'Божественная кара', abjure: 'Отвержение врагов' };

export function paladin(at: number, sheet: Sheet): Feature[] {
  const cha = Math.max(1, abilityMod(sheet, 'cha'));
  const dc = 8 + abilityMod(sheet, 'cha') + proficiency(sheet);
  const aura = at >= 18 ? 30 : 10;
  const n = names(sheet);
  const list: Feature[] = [
    {
      id: 'lay-on-hands',
      name: 'Наложение рук',
      text: `Запас ${String(at * 5)} хитов до долгого отдыха. Бонусное действие: коснитесь существа и восстановите ему хиты из запаса — отметка за каждые 5 хитов. 5 хитов из запаса вместо лечения снимают отравление${at >= 14 ? ', а ещё ослепление, очарование, глухоту, испуг, паралич или ошеломление' : ''}.`,
      uses: { max: at, recharge: 'long' },
    },
  ];
  if (at >= 2)
    list.push({
      id: 'paladins-smite',
      name: n.smite,
      text: `«${n.smite}» всегда подготовлена. Раз до долгого отдыха — без ячейки.`,
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 3)
    list.push({
      id: 'channel-divinity',
      name: 'Божественный канал',
      text: `Божественное чувство (бонусное действие): 10 минут вы знаете, где в 60 футах небожители, исчадия и нежить, и чувствуете освящённое или осквернённое место.${at >= 9 ? ` ${n.abjure} (действие): до ${String(cha)} существ в 60 футах — спасбросок Мудрости Сл ${String(dc)}; провал — испуганы на минуту или до урона, и за ход только двигаются, действуют или бонусно действуют — одно из трёх.` : ''}`,
      uses: {
        max: byLevel(at, [
          [3, 2],
          [11, 3],
        ]),
        recharge: 'short-one',
      },
    });
  if (at >= 5)
    list.push({
      id: 'faithful-steed',
      name: 'Верный скакун',
      text: '«Найти скакуна» всегда подготовлено. Раз до долгого отдыха — без ячейки.',
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 6)
    list.push({
      id: 'aura-of-protection',
      name: 'Аура защиты',
      text: `Вы и союзники в ${String(aura)} футах прибавляете +${String(cha)} к спасброскам, пока вы не недееспособны.${at >= 10 ? ' В ауре вас и союзников нельзя испугать (Аура отваги).' : ''}`,
    });
  if (at >= 11)
    list.push({
      id: 'radiant-strikes',
      name: 'Сияющие удары',
      text: 'Каждое попадание рукопашным оружием или безоружным ударом — ещё 1к8 урона излучением.',
      action: { combat: true, label: 'Сияющие удары', formula: '1к8' },
    });
  return list;
}

/** The Oath of Devotion, from the third level. */
export function devotion(at: number, sheet: Sheet): Feature[] {
  const cha = Math.max(1, abilityMod(sheet, 'cha'));
  const n = names(sheet);
  const list: Feature[] = [
    {
      id: 'sacred-weapon',
      name: 'Священное оружие',
      text: `Совершая действие «Атака», потратьте «Божественный канал»: 10 минут оружие в руке светится и бьёт с бонусом +${String(cha)} к попаданию; урон — обычный или излучением, на выбор при каждом попадании.`,
    },
  ];
  if (at >= 7)
    list.push({
      id: 'aura-of-devotion',
      name: 'Аура преданности',
      text: 'В вашей «Ауре защиты» вас и союзников нельзя очаровать.',
    });
  if (at >= 15)
    list.push({
      id: 'smite-of-protection',
      name: 'Защитная кара',
      text: `Произнеся «${n.smite}», до начала вашего следующего хода вы и союзники в ауре получаете укрытие наполовину.`,
    });
  if (at >= 20)
    list.push({
      id: 'holy-nimbus',
      name: 'Святой нимб',
      text: `Бонусное действие, на 10 минут: преимущество на спасброски против исчадий и нежити, +${String(cha + proficiency(sheet))} урона излучением врагам, начинающим ход в ауре, и яркий солнечный свет в ней. Повтор до долгого отдыха — ячейкой 5-го круга.`,
      uses: { max: 1, recharge: 'long' },
    });
  return list;
}
