import { describe, expect, it } from 'vitest';

import { ageOf, familyOf, suitsAge } from './families.ts';

describe("the library's families", () => {
  it.each([
    ['Детективный нуар о судебной ошибке', 'noir'],
    ['Политический шпионский триллер', 'noir'],
    ['Готический хоррор', 'dark'],
    ['Дарк-фэнтези: нисхождение в мир мёртвых', 'dark'],
    ['Научная фантастика', 'scifi'],
    ['Соларпанк и первый контакт', 'scifi'],
    ['Семейное путешествие между островами', 'light'],
    ['Комическое фэнтези', 'light'],
    ['Семейное морское расследование', 'light'],
    ['Уютный городской детектив / магический реализм', 'light'],
    ['Эпическое военное фэнтези', 'fantasy'],
    ['', 'fantasy'],
  ])('%s → %s', (genre, family) => {
    expect(familyOf(genre)).toBe(family);
  });
});

describe("a book's age", () => {
  it('is read from the rating and decides what suits the youngest player', () => {
    expect(ageOf('8+')).toBe(8);
    expect(ageOf('21+')).toBe(21);
    expect(ageOf('')).toBeNull();
    expect(ageOf(undefined)).toBeNull();
    expect(ageOf('для всех')).toBeNull();
    expect(suitsAge('8+', 8)).toBe(true);
    expect(suitsAge('12+', 8)).toBe(false);
    expect(suitsAge('12+', 14)).toBe(true);
    expect(suitsAge('18+', 16)).toBe(false);
    // A book that does not say is not offered to children.
    expect(suitsAge('', 16)).toBe(false);
  });
});
