import type { Sheet } from '../../data.ts';
import { abilityMod, jackOfAllTrades } from '../../sheet.ts';
import type { Feature } from '../features.ts';

/**
 * The Bard and the College of Lore (offline Stage 1636, ADR 0105), from the SRD 5.2.1 class
 * table, in the card's words and with the hero's numbers. The spells and their slots are the
 * sheet's (`spells-more.ts`); the Expertise and the College's three skills are in the build's
 * skills, and Jack of All Trades is in the sheet's own sums (`sheet.ts`). Of the spells Magical
 * Discoveries lets a Bard choose the card takes two (`MORE_SETS.bard`).
 */
/** The Bardic Inspiration die at a level: к6, к8 from the fifth, к10 from the tenth, к12 from the fifteenth. */
export const inspirationDie = (at: number): number =>
  at >= 15 ? 12 : at >= 10 ? 10 : at >= 5 ? 8 : 6;

const names = (sheet: Sheet) =>
  sheet.plain ? { inspiration: 'Воодушевление' } : { inspiration: 'Вдохновение барда' };

export function bard(at: number, sheet: Sheet): Feature[] {
  const cha = Math.max(1, abilityMod(sheet, 'cha'));
  const die = `1к${String(inspirationDie(at))}`;
  const n = names(sheet);
  const list: Feature[] = [
    {
      id: 'bardic-inspiration',
      name: n.inspiration,
      text: `Бонусное действие: существо в 60 футах, которое вас видит или слышит, получает кость ${die} на час. Один раз, провалив тест к20, оно бросает её и прибавляет к результату.${at >= 5 ? ' Нет использований — потратьте ячейку заклинания и верните одно (Источник вдохновения).' : ''}${at >= 18 ? ' Бросая инициативу с меньшим запасом, вы начинаете бой с двумя (Превосходное вдохновение).' : ''}`,
      uses: { max: cha, recharge: at >= 5 ? 'short-all' : 'long' },
      action: { label: 'Кость вдохновения', formula: die },
    },
  ];
  if (at >= 2)
    list.push({
      id: 'jack-of-all-trades',
      name: 'Мастер на все руки',
      text: `+${String(jackOfAllTrades(sheet))} к проверкам характеристик там, где у вас нет владения, — к навыкам и к инициативе; в листе уже учтено.`,
    });
  if (at >= 7)
    list.push({
      id: 'countercharm',
      name: 'Контрочарование',
      text: 'Реакция: вы или существо в 30 футах провалили спасбросок от очарования или испуга — спасбросок перебрасывается, и с преимуществом.',
    });
  if (at >= 10)
    list.push({
      id: 'magical-secrets',
      name: 'Тайны магии',
      text: 'Готовя заклинания, выбирайте их из списков барда, жреца, друида и волшебника.',
    });
  if (at >= 20)
    list.push({
      id: 'words-of-creation',
      name: 'Слова творения',
      text: '«Слово силы: исцеление» и «Слово силы: смерть» всегда подготовлены, и каждое можно направить ещё и на второе существо в 10 футах от первой цели.',
    });
  return list;
}

/** The College of Lore, from the third level. */
export function lore(at: number, sheet: Sheet): Feature[] {
  const die = `1к${String(inspirationDie(at))}`;
  const n = names(sheet);
  const list: Feature[] = [
    {
      id: 'cutting-words',
      name: 'Острое словцо',
      text: `Реакция: существо в 60 футах, которое вы видите, бросает урон или преуспело в проверке характеристики либо броске атаки — потратьте «${n.inspiration}», бросьте ${die} и вычтите из его броска.`,
      action: { label: 'Острое словцо', formula: die, spends: 'bardic-inspiration' },
    },
  ];
  if (at >= 6)
    list.push({
      id: 'magical-discoveries',
      name: 'Магические открытия',
      text: 'Два заклинания жреца, друида или волшебника подготовлены всегда: на карточке это «Огненный шар» и «Контрзаклинание».',
    });
  if (at >= 14)
    list.push({
      id: 'peerless-skill',
      name: 'Непревзойдённый навык',
      text: `Провалив проверку характеристики или бросок атаки, потратьте «${n.inspiration}»: бросьте ${die} и прибавьте. Провал остался провалом — вдохновение не тратится.`,
      action: { label: 'Непревзойдённый навык', formula: die },
    });
  return list;
}
