import { describe, expect, it } from 'vitest';

import type { Campaign, Chapter } from '../data.ts';
import type { JournalLine } from './journal.ts';
import { lastOpened, pathOf } from './path.ts';

const chapter = (number: number, place: string, clues: string[] = []): Chapter =>
  ({ number, place, clues, pages: [], title: `Глава ${String(number)}` }) as unknown as Chapter;

const campaign = {
  chapters: [
    chapter(1, 'harbour', ['map']),
    chapter(2, 'lighthouse'),
    chapter(3, 'cave'),
    chapter(4, 'isle'),
  ],
  clues: [
    { key: 'map', name: 'Карта пещер', place: 'cave' },
    { key: 'ring', name: 'Кольцо', place: 'isle' },
  ],
} as unknown as Campaign;

const H = 3_600_000;
const evening1 = new Date(2026, 11, 2, 19).getTime();
const evening2 = new Date(2026, 11, 9, 19).getTime();
const lines: JournalLine[] = [
  { at: evening1, kind: 'scene', text: 'Вечер первый', leaf: 'chapter:1', chapter: 1 },
  { at: evening1 + H, kind: 'scene', text: 'Вечер второй', leaf: 'chapter:2', chapter: 2 },
  { at: evening2, kind: 'scene', text: 'Вечер второй · Маяк', leaf: 'scene:2:0', chapter: 2 },
  { at: evening2 + H, kind: 'tv', text: 'На ТВ: Маяк' },
];

describe('the path through the evenings (offline Stage 1420)', () => {
  it('knows where the table is, what it played and what comes next by the book', () => {
    const rows = pathOf(campaign, 2, { played: [1], found: [] }, lines);
    expect(rows.map((r) => r.status)).toEqual(['played', 'here', 'next', 'later']);
    expect(rows[1]?.days).toEqual([
      new Date(2026, 11, 2).getTime(),
      new Date(2026, 11, 9).getTime(),
    ]);
    expect(rows[3]?.days).toEqual([]);
  });

  it('counts the chapter’s own clues the table found', () => {
    const rows = pathOf(campaign, 1, { played: [], found: ['map', 'ring'] }, lines);
    expect(rows.map((r) => r.status)).toEqual(['here', 'next', 'later', 'later']);
    expect(rows[0]?.clues).toEqual({ found: 1, of: 1 });
    expect(rows[2]?.clues).toEqual({ found: 0, of: 0 });
  });

  it('a played chapter the ribbon lies in stays «here» and played; nothing is a lock', () => {
    const rows = pathOf(campaign, 4, { played: [1, 2, 3, 4], found: [] }, []);
    expect(rows.map((r) => r.status)).toEqual(['played', 'played', 'played', 'here']);
    expect(rows[3]?.played).toBe(true);
    expect(rows.some((r) => r.status === 'next')).toBe(false);
  });

  it('without a ribbon or a log, the first chapter is next', () => {
    expect(pathOf(campaign, null, { played: [], found: [] }, [])[0]?.status).toBe('next');
    expect(lastOpened(lines)).toBe(2);
    expect(lastOpened([])).toBeNull();
  });
});
