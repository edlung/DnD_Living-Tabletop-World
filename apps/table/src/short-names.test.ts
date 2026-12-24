import { describe, expect, it } from 'vitest';

import { figureName } from './short-names.ts';

describe("a figure's short name", () => {
  it('says what a creature is, not what it is like, and keeps its number', () => {
    expect(figureName('Плетёный водонос 2')).toBe('Водонос 2');
    expect(figureName('Пустой дорожный плащ 1')).toBe('Плащ 1');
    expect(figureName('Тихий Садовник')).toBe('Садовник');
  });
  it('calls a hero by the first name', () => {
    expect(figureName('Арина Клен')).toBe('Арина');
    expect(figureName('Бран')).toBe('Бран');
    expect(figureName('Дикий')).toBe('Дикий');
    expect(figureName('Рыжая Соня')).toBe('Соня');
    // The library has them: their surnames stood in the row of turns.
    expect(figureName('Григорий Лужин')).toBe('Григорий');
    expect(figureName('Тая Рябина')).toBe('Тая');
  });
  it('calls whoever has a name by it, not by what they are', () => {
    expect(figureName('Пономарь Савва')).toBe('Савва');
    expect(figureName('Капитан Руна Чайная')).toBe('Руна');
    expect(figureName('Смотритель причала')).toBe('Смотритель');
    expect(figureName('Старый страж 2')).toBe('Страж 2');
  });
});
