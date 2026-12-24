import { h, type Html } from './html.ts';

/**
 * What common things cost (SRD 5.2.1, Equipment): a child asked to buy a rope, and nothing in the book
 * or on the phone said for how much (2026-12-24). A fantasy town's prices; a book set elsewhere takes
 * them as a measure of dear and cheap.
 */
const GOODS: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [
  [
    'В дорогу',
    [
      ['Верёвка, 50 футов', '1 зм'],
      ['Факел', '1 мм'],
      ['Фонарь', '5 зм'],
      ['Масло для фонаря', '1 см'],
      ['Трутница', '5 см'],
      ['Рюкзак', '2 зм'],
      ['Спальник', '1 зм'],
      ['Еда на день', '5 см'],
      ['Бурдюк', '2 см'],
      ['Палатка', '2 зм'],
    ],
  ],
  [
    'Для дела',
    [
      ['Крюк-кошка', '2 зм'],
      ['Лом', '2 зм'],
      ['Воровские инструменты', '25 зм'],
      ['Замок с ключом', '10 зм'],
      ['Кандалы', '2 зм'],
      ['Лестница, 10 футов', '1 см'],
      ['Зеркальце', '5 зм'],
      ['Чернила', '10 зм'],
      ['Лист бумаги', '2 см'],
    ],
  ],
  [
    'Для жизни',
    [
      ['Зелье лечения (2к4+2 хита)', '50 зм'],
      ['Лечебный набор', '5 зм'],
      ['Противоядие', '50 зм'],
      ['Святая вода', '25 зм'],
      ['Ночлег попроще', '1 см'],
      ['Хорошая комната', '8 см'],
      ['Кружка эля', '4 мм'],
      ['Скромный ужин', '1 см'],
    ],
  ],
];

export const goodsList = (): Html =>
  h`<details class="goods" data-k="goods"><summary>Сколько стоит</summary><p class="soft">Цены обычного города. 1 зм = 10 см = 100 мм.</p>${GOODS.map(
    ([name, rows]) =>
      h`<h4>${name}</h4><dl>${rows.map(([thing, price]) => h`<div><dt>${thing}</dt><dd>${price}</dd></div>`)}</dl>`,
  )}</details>`;

/** The same for the book's search. */
export const goodsText = (): string =>
  GOODS.flatMap(([, rows]) => rows.map(([thing, price]) => `${thing}: ${price}`)).join('. ');
