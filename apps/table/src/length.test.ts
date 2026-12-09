import { describe, expect, it } from 'vitest';

import { lengthFact, lengthLine } from './length.ts';

describe('a book’s length in one form', () => {
  it('reads sessions and minutes', () => {
    expect(lengthLine('8 сессий; 180 минут: вступление и повтор 15, три сцены по 45')).toBe(
      '8 вечеров · по 3 часа',
    );
    expect(lengthLine('8 сессий; 150 минут: 10 минут начала, три сцены по 40 минут')).toBe(
      '8 вечеров · по 2,5 часа',
    );
    expect(lengthLine('8 сессий; 165 минут: вход и повторение 15')).toBe(
      '8 вечеров · по 2 ч 45 мин',
    );
  });

  it('reads hours, written by digits or by words', () => {
    expect(lengthLine('8 сессий; 3 часа: 15 минут открытия')).toBe('8 вечеров · по 3 часа');
    expect(lengthLine('8 сессий; 2 часа 40 минут: 10 минут открытия')).toBe(
      '8 вечеров · по 2 ч 40 мин',
    );
    expect(lengthLine('8 сессий; Около трёх часов: три сцены по 50 минут')).toBe(
      '8 вечеров · около 3 часов',
    );
    expect(lengthLine('6 сессий; Около трёх часов десяти минут: пять сцен')).toBe(
      '6 вечеров · около 3 ч 10 мин',
    );
    expect(lengthLine('8 сессий; Около 150 минут: 10 минут приветствия')).toBe(
      '8 вечеров · около 2,5 часа',
    );
  });

  it('reads evenings, a range and a single evening', () => {
    expect(lengthLine('12 вечеров по 2,5–3,5 часа с паузой каждые 40–50 минут. Каждый вечер')).toBe(
      '12 вечеров · по 2,5–3,5 часа',
    );
    expect(lengthLine('12 вечеров: обычно 150–180 минут, финал 180–210 минут')).toBe(
      '12 вечеров · по 2,5–3 часа',
    );
    expect(lengthLine('Одна книга на один вечер: 2–3 часа, 3–5 героев третьего уровня.')).toBe(
      '1 вечер · 2–3 часа',
    );
  });

  it('keeps a line it cannot read, and the details after the colon', () => {
    expect(lengthLine('Как пойдёт. Обычно долго.')).toBe('Как пойдёт');
    expect(lengthFact('8 сессий; 180 минут: вступление 15, три сцены по 45')).toBe(
      '8 вечеров · по 3 часа: вступление 15, три сцены по 45',
    );
    expect(lengthFact('Как пойдёт.')).toBe('Как пойдёт.');
    expect(lengthFact(undefined)).toBeUndefined();
  });
});
