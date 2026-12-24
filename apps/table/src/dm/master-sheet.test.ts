import { describe, expect, it } from 'vitest';

import type { Campaign, Chapter } from '../data.ts';
import { buildIndex, search } from './find.ts';
import { leavesOf } from './leaves.ts';
import { guidesOf, sheetOf } from './master-sheet.ts';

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
