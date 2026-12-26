import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Campaign, Chapter } from '../data.ts';
import { buildIndex, search } from './find.ts';
import { leavesOf } from './leaves.ts';
import { boxesOf, guidesOf, sheetOf, sheetsOf, ticksOf, toggleTick } from './master-sheet.ts';
import { setRehearsal } from './rehearsal.ts';

const chapter = (number: number, guide?: Chapter['guide']) =>
  ({
    key: `c${String(number)}`,
    number,
    title: `Глава ${String(number)}`,
    place: 'yard',
    goal: '',
    readAloud: '',
    dmNote: '',
    people: [],
    clues: [],
    handouts: [],
    encounters: [],
    pages: [],
    ...(guide ? { guide } : {}),
  }) as unknown as Chapter;

const book = (...chapters: Chapter[]) =>
  ({
    id: 'test',
    title: 'Тест',
    chapters,
    people: [],
    heroes: [],
    encounters: [],
    clues: [],
    handouts: [],
    places: { yard: { key: 'yard', name: 'Двор', description: 'Двор у ворот', img: null } },
  }) as unknown as Campaign;

const sheet = {
  title: 'Лист мастера: часы и опоры',
  text: 'Часы. До показа восемь дней.\nОпоры: пять — уступает, Сл 12.\nДержите лист под рукой',
};
const other = { title: 'Если угля нет', text: 'Идите к соседям.\nСпросите Ольха.' };

describe('the master sheet', () => {
  it('is found on whatever evening the book wrote it, and in no book without one', () => {
    expect(sheetOf(book(chapter(1), chapter(2, [other, sheet])))).toBe(sheet);
    expect(sheetOf(book(chapter(1, [other])))).toBeUndefined();
  });

  it('leaves the other guides on their evening', () => {
    expect(guidesOf(chapter(2, [other, sheet]))).toEqual([other]);
    expect(guidesOf(chapter(1))).toEqual([]);
  });

  it('is found by the search and opens the book’s start', () => {
    const campaign = book(chapter(1, [sheet]));
    const leaves = leavesOf(campaign);
    const hit = search(buildIndex(campaign, leaves, {}), 'показа восемь')[0];
    expect(hit?.entry.title).toBe('Лист мастера');
    expect(leaves[hit?.entry.leaf ?? -1]?.kind).toBe('title');
  });
});

describe('the sheets at hand on an evening', () => {
  const guide = (title: string) => ({ title, text: title });
  const story = book(
    chapter(1, [guide('Отметки: что записать и где это вернётся'), guide('Лист мастера: часы')]),
    chapter(2),
    chapter(3, [guide('Пир: пять вспышек, четыре ложки'), guide('Кто что знает, где кто ночует')]),
  );
  const names = (evening: number) => sheetsOf(story, evening).map((x) => x.name);

  it('puts the evening’s own first, then the master sheet, then those of other evenings', () => {
    expect(names(3)).toEqual(['Пир', 'Кто что знает', 'Лист мастера', 'Отметки']);
    expect(names(1)).toEqual(['Отметки', 'Лист мастера', 'Пир', 'Кто что знает']);
    expect(names(2)).toEqual(['Лист мастера', 'Отметки', 'Пир', 'Кто что знает']);
  });

  it('numbers a sheet the same on every evening', () => {
    const numbers = (evening: number) =>
      Object.fromEntries(sheetsOf(story, evening).map((x) => [x.name, x.n]));
    expect(numbers(1)).toEqual(numbers(3));
  });

  it('has none in a book that writes none', () => {
    expect(sheetsOf(book(chapter(1), chapter(2)), 1)).toEqual([]);
  });

  it('keeps the words in quotes whole in a name', () => {
    const quoted = book(chapter(1, [guide('«Да, нет»: два ответа')]));
    expect(sheetsOf(quoted, 1)[0]?.name).toBe('«Да, нет»');
  });
});

describe('the boxes of a sheet', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    });
  });

  it('knows each by the words after it, and tells two of the same apart', () => {
    expect(boxesOf('[ ] взяты [ ] вернули — двор\n☐ железо у вас\n[ ] взяты')).toEqual([
      'взяты',
      'вернули — двор',
      'железо у вас',
      'взяты (2)',
    ]);
  });

  it('names a box with nothing after it by the words before it', () => {
    expect(boxesOf('Тася друг ☐ · Веста знает ☐. Дальше')).toEqual(['Тася друг', 'Веста знает']);
    expect(boxesOf('Клетки: ☐☐☐. Грохнуло')).toEqual(['Клетки', 'Клетки (2)', 'Клетки (3)']);
    expect(boxesOf('☐')).toEqual(['—']);
  });

  it('keeps a tick for this table and this sheet, until it is taken off', () => {
    toggleTick('book', 'Камень', 'взяты');
    toggleTick('book', 'Камень', 'двор');
    expect(ticksOf('book', 'Камень')).toEqual(['взяты', 'двор']);
    expect(ticksOf('book', 'Пир')).toEqual([]);
    expect(ticksOf('book~2', 'Камень')).toEqual([]);
    toggleTick('book', 'Камень', 'взяты');
    expect(ticksOf('book', 'Камень')).toEqual(['двор']);
  });

  it('forgets what was ticked in a rehearsal', () => {
    toggleTick('book', 'Камень', 'двор');
    setRehearsal('book', true);
    toggleTick('book', 'Камень', 'взяты');
    setRehearsal('book', false);
    expect(ticksOf('book', 'Камень')).toEqual(['двор']);
  });

  it('is not misled by a state file of another shape', () => {
    localStorage.setItem('ltw-table:sheet-ticks:book', '["x"]');
    expect(ticksOf('book', 'Камень')).toEqual([]);
    localStorage.setItem('ltw-table:sheet-ticks:book', '{"Камень":[1,"двор"]}');
    expect(ticksOf('book', 'Камень')).toEqual(['двор']);
  });
});
