import { describe, expect, it } from 'vitest';

import { fateOf } from './check-fate.ts';

describe('what came of a check, in the step’s own words', () => {
  it('tells the two halves apart, however the book has named them', () => {
    expect(
      fateOf('Сила (Атлетика) Сл 10. Успех: удержался у стены. Провал: выдох уносит.'),
    ).toEqual({
      won: 'Удержался у стены.',
      lost: 'Выдох уносит.',
    });
    expect(fateOf('Харизма Сл 13.\nВышло: гора поняла.\nНе вышло: она переигрывает.')).toEqual({
      won: 'Гора поняла.',
      lost: 'Она переигрывает.',
    });
    expect(
      fateOf('Сл 13, с преимуществом. Вышло — отметьте «решился». Не вышло — «Старый я»: отказал.'),
    ).toEqual({ won: 'Отметьте «решился».', lost: '«Старый я»: отказал.' });
  });

  it('leaves out a half that is written elsewhere, and says nothing where nothing is told apart', () => {
    expect(fateOf('Сл 12. Успех: дошли. Провал — на карточке проверки.')).toEqual({
      won: 'Дошли.',
    });
    expect(fateOf('Проверка по выбору игрока. Успех здесь ничего не решает.')).toEqual({});
    expect(fateOf(undefined)).toEqual({});
  });
});
