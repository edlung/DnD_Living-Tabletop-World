import { describe, expect, it } from 'vitest';

import { handoutPages, ROWS, rowsOf } from './handout-pages.ts';

const taken = (page: string) => page.split('\n').reduce((sum, line) => sum + rowsOf(line), 0);

describe('a handout’s pages for the TV', () => {
  it('keeps a short letter on one page', () => {
    expect(handoutPages('Дорогой друг.\n\nЖду у моста.')).toEqual(['Дорогой друг.\nЖду у моста.']);
    expect(handoutPages('')).toEqual(['']);
    expect(handoutPages(undefined)).toEqual(['']);
  });

  it('cuts a long one between paragraphs, losing nothing', () => {
    const paragraphs = Array.from({ length: 6 }, (_, i) =>
      `${String(i)} ${'слово '.repeat(40)}`.trim(),
    );
    const pages = handoutPages(paragraphs.join('\n'));
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(taken(page)).toBeLessThanOrEqual(ROWS);
    expect(pages.join('\n').split('\n')).toEqual(paragraphs);
  });

  it('counts rows, not letters: a list of short lines fills a page sooner', () => {
    const list = Array.from({ length: 20 }, (_, i) => `${String(i)} — строка`);
    const pages = handoutPages(list.join('\n'));
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(page.split('\n').length).toBeLessThanOrEqual(9);
    expect(pages.join('\n').split('\n')).toEqual(list);
  });

  it('cuts one long paragraph between its sentences', () => {
    const text = Array.from({ length: 60 }, (_, i) => `Фраза номер ${String(i)} идёт здесь.`).join(
      ' ',
    );
    const pages = handoutPages(text, 4);
    expect(pages.length).toBeGreaterThan(2);
    for (const page of pages) expect(taken(page)).toBeLessThanOrEqual(4);
    expect(pages.join(' ').replace(/\n/g, ' ')).toBe(text);
  });
});
