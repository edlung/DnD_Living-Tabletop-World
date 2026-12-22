import { describe, expect, it } from 'vitest';

import type { Campaign, Chapter } from '../data.ts';
import { buildIndex, search } from './find.ts';
import { leavesOf } from './leaves.ts';
import { eveningGuides, masterSheet, sheetOf } from './master-sheet.ts';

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
  it('is found on whatever evening the book wrote it, one named section a line', () => {
    const campaign = book(chapter(1), chapter(2, [other, sheet]));
    expect(sheetOf(campaign)).toBe(sheet);
    const html = masterSheet(campaign).text;
    expect(html).toContain('<summary>Лист мастера: часы и опоры</summary>');
    expect(html).toContain('<h4>Часы</h4>');
    expect(html).toContain('<h4>Опоры</h4>');
    expect(html).toContain('<b class="dc">Сл&nbsp;12</b>');
    expect(html).toContain('Держите лист под рукой');
    expect(html.match(/<h4>/g)).toHaveLength(2);
  });

  it('leaves the other guides on their evening, with their line breaks', () => {
    const html = eveningGuides(chapter(2, [other, sheet])).text;
    expect(html).toContain('Если угля нет');
    expect(html).toContain('<p>Спросите Ольха.</p>');
    expect(html).not.toContain('Лист мастера');
    expect(eveningGuides(chapter(2, [sheet])).text).toBe('');
  });

  it('is nothing in a book without one', () => {
    expect(masterSheet(book(chapter(1, [other]))).text).toBe('');
  });

  it('is found by the search and opens the book’s start', () => {
    const campaign = book(chapter(1, [sheet]));
    const leaves = leavesOf(campaign);
    const hit = search(buildIndex(campaign, leaves, {}), 'показа восемь')[0];
    expect(hit?.entry.title).toBe('Лист мастера');
    expect(leaves[hit?.entry.leaf ?? -1]?.kind).toBe('title');
  });
});
