import type { Hero } from '../../apps/table/src/data.ts';
import { SPELLS, circleName, spellsOf } from '../../apps/table/src/player/spells.ts';
import { weaponRoll } from '../../apps/table/src/sheet.ts';
import {
  ABILITIES,
  ABILITY,
  CLASSES,
  SKILLS,
  WEAPONS,
  plural,
  signed,
} from '../../apps/table/src/words.ts';
import { swap, words } from './html.ts';

/**
 * A hero's numbers on the studio's pages. The studio's builders wrote one of four sheets for every
 * hero; since offline Stage 1631 each has a build of the own (`assets/table-editions/heroes.json`),
 * so the pages take the numbers of the pack, the ones on the hero's card at the table.
 */
type Numbers = Pick<Hero, 'name' | 'sheet' | 'weapons' | 'spells'>;

export const className = (hero: Pick<Hero, 'sheet'>): string => {
  const id = hero.sheet.classes[0]?.classId ?? '';
  return CLASSES[id] ?? id;
};
export const levelOf = (hero: Pick<Hero, 'sheet'>): number => hero.sheet.classes[0]?.level ?? 3;

export const vitals = ({ sheet }: Pick<Hero, 'sheet'>): string =>
  `Хиты ${String(sheet.hitPoints.max)} · КД ${String(sheet.armorClass)} · Скорость ${String(sheet.speedFt)} футов`;

/** «Рапира (+5, 1к8+3)»: the card's own roll. */
function arms(hero: Numbers): string {
  return hero.weapons
    .flatMap(({ id }) => {
      const roll = weaponRoll(hero.sheet, id);
      const name = WEAPONS[id]?.name;
      return roll && name ? [`${name} (${signed(roll.attack)}, ${roll.damage})`] : [];
    })
    .join(', ');
}

/** The spells of the card by circle, and the slots; nothing for a hero who casts none. */
function magic(hero: Numbers): string[] {
  const spells = spellsOf(hero.sheet, hero.spells);
  if (!spells.length) return [];
  const circles = [...new Set(spells.map(({ id }) => SPELLS[id]?.level ?? 0))];
  const slots = hero.sheet.spellSlots.max.flatMap((n, i) =>
    n > 0 ? [`${String(i + 1)} круг — ${String(n)}`] : [],
  );
  return [
    ...circles.map((circle) => {
      const names = spells.flatMap(({ id }) =>
        (SPELLS[id]?.level ?? 0) === circle ? [SPELLS[id]?.name ?? id] : [],
      );
      return `${circle === 0 ? 'Заговоры' : `Заклинания, ${circleName(circle)}`}: ${names.join(', ')}.`;
    }),
    `Ячейки: ${slots.join(', ')}.`,
  ];
}

export function numbers(hero: Numbers): string {
  const { sheet } = hero;
  const scores = ABILITIES.map((a) => `${ABILITY[a].name} ${String(sheet.abilities[a])}`);
  const skills = sheet.skills.proficient.map((id) => SKILLS[id]?.name ?? id);
  const lines = [
    `Навыки: ${skills.sort((a, b) => a.localeCompare(b, 'ru')).join(', ')}.`,
    `Оружие: ${arms(hero)}.`,
    ...magic(hero),
  ];
  return `<p class="meta">${vitals(hero)}<br>${scores.join(' · ')}</p><p>${lines.map(words).join('<br>')}</p>`;
}

const NOTE =
  'Образ героя свободно меняется вместе с мастером. Числа — те же, что на листе героя за столом.';
const OLD_LINE = String.raw`<p class="meta">Хиты[\s\S]*?</p>\s*<p>[\s\S]*?</p>`;

/** «воина, плута и друида»: the classes a page says its sheets use. */
const OF_CLASS: Readonly<Record<string, string>> = {
  fighter: 'воина',
  rogue: 'плута',
  cleric: 'жреца',
  wizard: 'волшебника',
  barbarian: 'варвара',
  monk: 'монаха',
  paladin: 'паладина',
  ranger: 'следопыта',
  bard: 'барда',
  druid: 'друида',
  sorcerer: 'чародея',
  warlock: 'колдуна',
};
function classes(heroes: readonly Numbers[]): string {
  const have = new Set(heroes.map((hero) => hero.sheet.classes[0]?.classId));
  const named = Object.entries(OF_CLASS).flatMap(([id, word]) => (have.has(id) ? [word] : []));
  return `${named.slice(0, -1).join(', ')} и ${named.at(-1) ?? ''}`;
}

/** One players' page: every hero's line under the picture, and the numbers. */
export function playersPage(page: string, heroes: readonly Numbers[], book: string): string {
  const heads = [
    ...page.matchAll(/<div class="eyebrow">(\d+) (?:год|года|лет) · [^<]*<\/div><h2>/g),
  ];
  if (!heads.length) return page; // the three family books tell what a hero can try, without numbers
  if (heads.length !== heroes.length)
    throw new Error(
      `${book}: ${String(heads.length)} heroes on the page, ${String(heroes.length)} in the book`,
    );
  let out = page
    .slice(0, heads[0]?.index)
    .replace(
      /(Подготовленные листы используют классы )[^<]*?( \d-го уровня)/,
      (_all, before: string, after: string) => before + classes(heroes) + after,
    );
  heads.forEach((head, i) => {
    const hero = heroes[i];
    const block = page.slice(head.index, heads[i + 1]?.index);
    if (!hero || !block.includes(`<h2>${words(hero.name)}</h2>`))
      throw new Error(`${book}: another hero stands at place ${String(i + 1)}`);
    const age = Number(head[1]);
    const line = `${String(age)} ${plural(age, 'год', 'года', 'лет')} · ${className(hero).toLowerCase()} · уровень ${String(levelOf(hero))}`;
    let text = block.replace(
      /^<div class="eyebrow">[^<]*<\/div>/,
      `<div class="eyebrow">${line}</div>`,
    );
    const what = `${book}, ${hero.name}`;
    if (text.includes('<section class="panel sheet">'))
      text = swap(
        text,
        /(<section class="panel sheet"><h3>[^<]*<\/h3>)[\s\S]*?<\/section>/,
        `${/<section class="panel sheet"><h3>[^<]*<\/h3>/.exec(text)?.[0] ?? ''}${numbers(hero)}<p>${NOTE}</p></section>`,
        what,
      );
    else if (text.includes('<p class="meta">Хиты'))
      text = swap(text, new RegExp(OLD_LINE), numbers(hero), what);
    else {
      const role = /<h2>[^<]*<\/h2><p>[^<]*<\/p>/.exec(text)?.[0];
      if (!role) throw new Error(`${what}: no place for the numbers`);
      text = text.replace(role, () => role + numbers(hero));
    }
    out += text;
  });
  return out;
}
