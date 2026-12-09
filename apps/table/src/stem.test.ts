import { describe, expect, it } from 'vitest';

import { fold, hasStems, stem, stemsOf, wordAt } from './stem.ts';

describe('a word’s stem for the searches', () => {
  it('drops one case or number ending', () => {
    expect(stem('колесо')).toBe('колес');
    expect(stem('колесе')).toBe('колес');
    expect(stem('засовы')).toBe('засов');
    expect(stem('Сломанного')).toBe('сломанн');
    expect(stem('маяками')).toBe('маяк');
  });

  it('leaves a short word whole', () => {
    expect(stem('лес')).toBe('лес');
    expect(stem('яма')).toBe('яма');
    expect(stem('Тэс')).toBe('тэс');
  });

  it('finds a book by another form of its word', () => {
    const title = fold('Ночь в «Сломанном колесе» классическое фэнтези');
    expect(hasStems(title, 'колесо')).toBe(true);
    expect(hasStems(title, 'сломанное колесо')).toBe(true);
    expect(hasStems(title, 'колесо маяк')).toBe(false);
    expect(hasStems(title, 'я')).toBe(false);
  });

  it('finds a number whole', () => {
    expect(hasStems(fold('Книга 3 сказка'), 'книги 3')).toBe(true);
    expect(hasStems(fold('Книга 30 сказка'), 'книга 3')).toBe(false);
    expect(hasStems(fold('Книга 5 сказка'), 'книга 3')).toBe(false);
  });

  it('says where the found word stands', () => {
    const text = fold('На двери тяжёлый засов, и он задвинут.');
    expect(stemsOf('засовы')).toEqual(['засов']);
    expect(wordAt(text, 'засов')).toEqual({ at: text.indexOf('засов'), length: 5 });
    expect(wordAt(text, 'окн')).toBeNull();
  });
});
