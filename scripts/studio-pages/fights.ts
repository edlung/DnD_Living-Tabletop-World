import type { Encounter, StatBlock } from '../../apps/table/src/data.ts';
import { plural, signed } from '../../apps/table/src/words.ts';
import { box, esc, p, words } from './html.ts';

/**
 * The maps' page of a book: every fight in the order of the evenings, in the words of its source and
 * with the numbers the pack counts for each party (`apps/table/src/fight/balance.ts`). The studio's
 * builders printed one opponent for all fights, which the game has not used since offline Stage 1640.
 */
export interface FightSource {
  readonly key: string;
  readonly title: string;
  readonly trigger: string;
  readonly objective: string;
  readonly peaceful?: string;
  readonly tactics: string;
  readonly scaling?: string;
  readonly terrain: string;
  readonly mandatory?: boolean;
  readonly foeName?: string;
  readonly foeDescription?: string;
  readonly foes?: readonly { readonly name: string; readonly description: string }[];
  readonly boss?: { readonly name: string; readonly description: string };
}
export interface Party {
  readonly size: number;
  readonly encounters: readonly Encounter[];
}
export interface Evening {
  readonly number: number;
  readonly level?: number;
  readonly encounters: readonly string[];
}

const column = (x: number): string => String.fromCharCode(65 + x);
export const square = (at: { readonly x: number; readonly y: number }): string =>
  `${column(at.x)}${String(at.y + 1)}`;
export const players = (n: number): string =>
  `${String(n)} ${plural(n, 'игрок', 'игрока', 'игроков')}`;
const bare = (name: string): string => name.replace(/ \d+$/, '');

export function stats(block: StatBlock): string {
  // A spear struck with and a spear thrown read the same: once is enough.
  const attacks = new Set(
    block.attacks.map(({ name, bonus, damage }) => {
      const plus = damage.bonus ? signed(damage.bonus) : '';
      return `${name} ${signed(bonus)}, ${String(damage.count)}к${String(damage.sides)}${plus}`;
    }),
  );
  const many = block.attacksPerAction > 1 ? `, атак за ход ${String(block.attacksPerAction)}` : '';
  return `хиты ${String(block.hitPoints.max)}, КД ${String(block.armorClass)}, скорость ${String(block.speedFt)} футов${many} (${[...attacks].join('; ')})`;
}

/** The opponents of one fight at one table: those with the same numbers stand together. */
export function opponents(fight: Encounter): string {
  const groups = new Map<string, number>();
  for (const { entity, side } of fight.combatants) {
    if (side === 'party') continue;
    const foe = fight.foes[entity];
    if (!foe) throw new Error(`${fight.key}: ${entity} has no numbers`);
    const line = `${bare(foe.name)}|${stats(foe.statBlock)}`;
    groups.set(line, (groups.get(line) ?? 0) + 1);
  }
  return [...groups]
    .map(([line, count]) => {
      const [name = '', numbers = ''] = line.split('|');
      return `${name}${count > 1 ? ` × ${String(count)}` : ''}: ${numbers}`;
    })
    .join('; ');
}

export const byParty = (key: string, parties: readonly Party[]): string =>
  `<ul>${parties
    .flatMap(({ size, encounters }) => {
      const fight = encounters.find((e) => e.key === key);
      return fight ? [`<li>${players(size)}. ${words(opponents(fight))}</li>`] : [];
    })
    .join('')}</ul>`;

/** «G5, H5, G6»: row by row, whatever order the battlefield names them in. */
export const squares = (list: readonly { x: number; y: number }[]): string =>
  [...list]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map(square)
    .join(', ') || 'нет';

/** Drawings: one without figures for a book that has it, or one for every party. */
export interface Drawings {
  readonly plain: boolean;
  /** The series' style lets a wide map scroll sideways in its own frame. */
  readonly scrolls: boolean;
}
export const drawing = (key: string, size: number, { plain }: Drawings): string =>
  `maps/${key}${plain ? '' : `-${String(size)}`}.svg`;

const framed = (map: string, title: string, scrolls: boolean): string =>
  scrolls
    ? `<div class="map-scroll" tabindex="0" role="region" aria-label="Карта встречи: ${esc(title)}">${map}</div>`
    : map;

/** The first squares of both sides. */
export function places(fight: Encounter): string {
  const of = (party: boolean) =>
    fight.combatants.filter((c) => (c.side === 'party') === party).map((c) => square(c.position));
  return `Начало: герои ${of(true).join(', ')}; противники ${of(false).join(', ')}.`;
}

export function mapsBody(
  sources: readonly FightSource[],
  evenings: readonly Evening[],
  parties: readonly Party[],
  size: number,
  drawings: Drawings,
): string {
  const usual = parties.find((party) => party.size === size);
  if (!usual) throw new Error(`No party of ${String(size)}`);
  const at = (key: string) => evenings.find((e) => e.encounters.includes(key));
  const order = [...sources].sort((a, b) => (at(a.key)?.number ?? 99) - (at(b.key)?.number ?? 99));
  const sections = order.map((e) => {
    const fight = usual.encounters.find((one) => one.key === e.key);
    if (!fight) throw new Error(`${e.key}: the pack has no such fight`);
    const { width, height, difficult = [], cover = [] } = fight.battlefield;
    const evening = at(e.key);
    const said =
      e.foes ?? (e.foeName ? [{ name: e.foeName, description: e.foeDescription ?? '' }] : []);
    const people = [...said, ...(e.boss ? [e.boss] : [])]
      .filter((x, i, all) => x.description && all.findIndex((y) => y.name === x.name) === i)
      .map(({ name, description }) => p(`${name}. ${description}`))
      .join('');
    const file = drawing(e.key, size, drawings);
    const links = drawings.plain
      ? `<a href="${file}">Открыть карту для печати</a>`
      : parties
          .map(
            (party) =>
              `<a href="${drawing(e.key, party.size, drawings)}" download>Карта, ${players(party.size)}</a>`,
          )
          .join('');
    const when = evening
      ? `Вечер ${String(evening.number)} · герои ${String(evening.level ?? 3)}-го уровня · `
      : '';
    return box(
      e.title,
      `<p class="meta">${when}поле ${String(width)} × ${String(height)}, клетка 5 футов</p>` +
        p(e.trigger) +
        `<h3>Цель</h3>${p(e.objective)}` +
        (e.peaceful ? `<h3>Обойтись без боя</h3>${p(e.peaceful)}` : '') +
        `<h3>Противники</h3>${people}${byParty(e.key, parties)}` +
        `<h3>Поведение противников</h3>${p(e.tactics)}` +
        (e.scaling ? `<h3>Размер группы</h3>${p(e.scaling)}` : '') +
        `<h3>Поле</h3>${p(e.terrain)}` +
        p(`Трудная местность: ${squares(difficult)}. Укрытия: ${squares(cover)}.`) +
        p(`${places(fight)} Так стоят ${players(size)}.`) +
        framed(
          `<img class="map" src="${file}" alt="Поле ${String(width)} на ${String(height)} клеток" loading="lazy">`,
          e.title,
          drawings.scrolls,
        ) +
        `<div class="actions">${links}</div>`,
    );
  });
  return (
    box(
      'Как читать эту страницу',
      p(
        'Бой начинает только мастер, и только если до него дошло: у каждой встречи есть выход без боя. На полке игры та же встреча лежит на странице «Стол», с кнопкой «Начать бой», и числа там те же, что здесь: игра считает их для вашего состава и уровня вечера.',
      ) +
        p(
          drawings.plain
            ? 'На схеме клетки с крестом — трудная местность, синие квадраты — укрытие: маленький закрывает наполовину, большой на три четверти или целиком. Фигуры расставляет мастер.'
            : 'На схеме песочные клетки — трудная местность, серо-синие — укрытие. Синие круги — герои, красные — противники.',
        ),
    ) + sections.join('')
  );
}
