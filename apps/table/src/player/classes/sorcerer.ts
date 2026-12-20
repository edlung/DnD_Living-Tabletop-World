import type { Sheet } from '../../data.ts';
import { abilityMod } from '../../sheet.ts';
import { plural } from '../../words.ts';
import type { Feature } from '../features.ts';

/**
 * The Sorcerer and the Draconic Sorcery (offline Stage 1638, ADR 0105), from the SRD 5.2.1 class
 * table, in the card's words and with the hero's numbers. The spells and their slots are the
 * sheet's (`spells-more.ts`); the hit points and the armour class of the Draconic Resilience are
 * in the sheet (`levels.ts`, the build). Of the ten Metamagic options the card takes two at the
 * second level, two at the tenth and two at the seventeenth.
 */
export function sorcerer(at: number, sheet: Sheet): Feature[] {
  const cha = Math.max(1, abilityMod(sheet, 'cha'));
  const list: Feature[] = [
    {
      id: 'innate-sorcery',
      name: 'Врождённое чародейство',
      text: `Бонусное действие, на минуту: Сл ваших заклинаний чародея на 1 выше, и атаки ими — с преимуществом.${at >= 7 ? ' Нет использований — включите за 2 единицы чародейства; пока оно действует, к заклинанию можно приложить две метамагии (Воплощённое чародейство).' : ''}${at >= 20 ? ' Пока оно действует, раз в ход метамагия не стоит единиц (Магический апофеоз).' : ''}`,
      uses: { max: 2, recharge: 'long' },
    },
  ];
  if (at >= 2)
    list.push(
      {
        id: 'font-of-magic',
        name: 'Источник магии',
        text: `${String(at)} ${plural(at, 'единица', 'единицы', 'единиц')} чародейства до долгого отдыха. Ячейку можно обратить в единицы — по её кругу. Бонусным действием единицы становятся ячейкой до долгого отдыха: 1-й круг — 2 единицы, 2-й — 3${at >= 5 ? ', 3-й — 5' : ''}${at >= 7 ? ', 4-й — 6' : ''}${at >= 9 ? ', 5-й — 7' : ''}.${at >= 5 ? ` Раз до долгого отдыха короткий отдых возвращает до ${String(Math.floor(at / 2))} единиц (Чародейское восстановление).` : ''}`,
        uses: { max: at, recharge: 'long' },
      },
      {
        id: 'metamagic',
        name: 'Метамагия',
        text: `Одна на заклинание, за единицы чародейства. Ускоренное (2): заклинание с временем «действие» — бонусным действием; другое заклинание круга в этот ход не сотворить. Усиленное (1): перебросьте до ${String(cha)} костей урона; сочетается с другой метамагией.${at >= 10 ? ` Непреодолимое (2): одна цель делает спасброски от заклинания с помехой. Аккуратное (1): до ${String(cha)} существ преуспевают в спасброске сами и не получают урона там, где получили бы половину.` : ''}${at >= 17 ? ' Неуловимое (1): без слов, жестов и недорогих компонентов. Удвоенное (1): заклинание, которое ячейкой выше берёт ещё одну цель, считается на круг выше.' : ''}`,
      },
    );
  return list;
}

/** The Draconic Sorcery, from the third level. */
export function draconic(at: number, sheet: Sheet): Feature[] {
  const cha = Math.max(1, abilityMod(sheet, 'cha'));
  const list: Feature[] = [
    {
      id: 'draconic-resilience',
      name: 'Драконья стойкость',
      text: `Хитов на ${String(at)} больше, и без доспеха КД — 10 + Ловкость + Харизма: в листе уже учтено.`,
    },
    {
      id: 'draconic-spells',
      name: 'Драконьи заклинания',
      text: `Всегда подготовлены: «Смена обличья», «Цветной шарик», «Приказ», «Дыхание дракона»${at >= 5 ? ', «Страх», «Полёт»' : ''}.`,
    },
  ];
  if (at >= 6)
    list.push({
      id: 'elemental-affinity',
      name: 'Родство со стихией',
      text: `Выберите кислоту, холод, огонь, электричество или яд: у вас сопротивление этому урону, и к одному броску урона заклинания этого вида прибавляется +${String(cha)}.`,
    });
  if (at >= 14)
    list.push({
      id: 'dragon-wings',
      name: 'Крылья дракона',
      text: 'Бонусное действие: на час у вас крылья и полёт 60 футов. Повтор до долгого отдыха — за 3 единицы чародейства.',
      uses: { max: 1, recharge: 'long' },
    });
  if (at >= 18)
    list.push({
      id: 'dragon-companion',
      name: 'Спутник-дракон',
      text: '«Призыв дракона» всегда подготовлен, без материального компонента. Раз до долгого отдыха — без ячейки; и можно сотворить его без концентрации, тогда он длится минуту.',
      uses: { max: 1, recharge: 'long' },
    });
  return list;
}
