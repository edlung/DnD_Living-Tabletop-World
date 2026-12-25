import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { buildBook } from './book.ts';
import { fightCard } from './fight-card.ts';
import { libraryBooks } from './sources.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const books = await libraryBooks(root);

/** Numbers of a foe written by hand: the app counts them itself (ADR 0104), so these are untrue. */
const BY_HAND =
  /\d+ ?хит(?:а|ов|ами)?(?![а-яё])|хит\w*:? \d|(?<![а-яё])КД 1[0-4](?!\d)|урон 1к|на 1к4/iu;

describe('the words beside a fight', () => {
  it('start a line each and add the field and the number of heroes', () => {
    expect(
      fightCard('Ночью. Цель: Дойти. Тактика: Стоят.', {
        key: 'x',
        terrain: 'Посреди двора лёд.',
        scaling: 'Втроём ведите одного.',
      }),
    ).toBe(
      'Ночью.\nЦель: Дойти.\nТактика: Стоят.\nПоле: Посреди двора лёд.\nСколько вас: Втроём ведите одного.',
    );
    expect(fightCard('Ночью.')).toBe('Ночью.');
  });

  it.each(books.map((book) => [book.id, book] as const))('%s', async (_id, spec) => {
    const { book } = await buildBook(root, spec, { encode: false });
    const { encounters } = book as unknown as { encounters: { key: string; trigger: string }[] };
    const wrong = encounters.flatMap(({ key, trigger }) =>
      trigger
        .split('\n')
        .filter((line) => /^(?:Поле|Сколько вас): /.test(line) && BY_HAND.test(line))
        .map((line) => `${key}: ${line}`),
    );
    expect(wrong).toEqual([]);
  });
});
