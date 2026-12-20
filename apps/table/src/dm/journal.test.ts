import { describe, expect, it } from 'vitest';

import type { Chapter } from '../data.ts';
import {
  addLine,
  chapterStart,
  evenings,
  lastEvening,
  MAX,
  spoken,
  summarize,
  type JournalLine,
} from './journal.ts';
import { paceOf } from './pace.ts';

const H = 3_600_000;
const M = 60_000;
const day = Date.UTC(2026, 10, 29, 18);

const lines: JournalLine[] = [
  { at: day, kind: 'scene', text: 'Вечер первый', leaf: 'chapter:1', chapter: 1 },
  { at: day + 10 * M, kind: 'tv', text: 'На ТВ: Гавань' },
  {
    at: day + 20 * M,
    kind: 'scene',
    text: 'Вечер первый · Пристань',
    leaf: 'scene:1:0',
    chapter: 1,
  },
  { at: day + 60 * M, kind: 'fight', text: 'Бой «Засада» окончен: раундов 3' },
  { at: day + 90 * M, kind: 'scene', text: 'Вечер первый · Маяк', leaf: 'scene:1:1', chapter: 1 },
  { at: day + 26 * H, kind: 'scene', text: 'Вечер первый · Маяк', leaf: 'scene:1:1', chapter: 1 },
];

describe('the evening’s log (offline Stage 1380)', () => {
  it('cuts evenings at a pause of six hours and tells where the table stopped', () => {
    expect(evenings(lines).map((e) => e.length)).toEqual([5, 1]);
    const first = summarize(evenings(lines)[0] ?? []);
    expect(first).toMatchObject({
      minutes: 90,
      scenes: ['Вечер первый', 'Вечер первый · Пристань', 'Вечер первый · Маяк'],
      stopped: { text: 'Вечер первый · Маяк', leaf: 'scene:1:1' },
      fights: ['Бой «Засада» окончен: раундов 3'],
      shown: 1,
    });
  });

  it('«в прошлый раз» is the evening before the one going on, or the last one when it is over', () => {
    expect(lastEvening(lines, day + 26 * H + M)?.start).toBe(day);
    expect(lastEvening(lines.slice(0, 5), day + 30 * H)?.start).toBe(day);
    expect(lastEvening(lines.slice(0, 5), day + 2 * H)).toBeNull();
    expect(lastEvening([], day)).toBeNull();
  });

  it('writes a line once within two minutes and keeps at most MAX', () => {
    const line: JournalLine = { at: day, kind: 'tv', text: 'На ТВ: Гавань' };
    expect(addLine([line], { ...line, at: day + M })).toHaveLength(1);
    expect(addLine([line], { ...line, at: day + 3 * M })).toHaveLength(2);
    const many = Array.from({ length: MAX }, (_v, i) => ({ ...line, at: i, text: String(i) }));
    expect(addLine(many, { ...line, at: MAX + 1 })).toHaveLength(MAX);
  });

  it('finds where this evening began a chapter, and on which scene', () => {
    expect(chapterStart(lines, 1, day + 26 * H + M)).toEqual({ at: day + 26 * H, page: 1 });
    expect(chapterStart(lines, 1, day + 40 * H)).toBeNull();
    expect(chapterStart(lines, 2, day + 26 * H + M)).toBeNull();
    expect(spoken(45)).toBe('45 мин');
    expect(spoken(125)).toBe('2 ч 05 мин');
  });
});

describe('the pace from the scenes’ minutes', () => {
  const chapter = {
    pages: [{ minutes: 30 }, { minutes: 45 }, { minutes: 45 }],
  } as unknown as Chapter;

  it('is on time inside the scene’s stretch, give or take five minutes', () => {
    expect(paceOf(chapter, 1, 0, 50 * M)).toEqual({
      elapsed: 50,
      total: 120,
      from: 30,
      to: 75,
      off: 0,
    });
    expect(paceOf(chapter, 1, 0, 80 * M)?.off).toBe(0);
    expect(paceOf(chapter, 1, 0, 95 * M)?.off).toBe(20);
    expect(paceOf(chapter, 2, 0, 40 * M)?.off).toBe(-35);
  });

  it('says nothing for a book without minutes', () => {
    const bare = { pages: [{}, {}] } as unknown as Chapter;
    expect(paceOf(bare, 0, 0, M)).toBeNull();
  });
});
