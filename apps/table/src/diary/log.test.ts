import { describe, expect, it } from 'vitest';

import {
  appended,
  diaryFile,
  diaryFileName,
  line,
  placeWords,
  pressWords,
  readEntries,
  summary,
  type DiaryEntry,
} from './log.ts';

const entry = (t: number, k: DiaryEntry['k'] = 'press', w = 'x'): DiaryEntry => ({
  t,
  s: 'dm',
  k,
  w,
});

describe('the evening’s diary', () => {
  it('keeps the newest entries, each on one short line', () => {
    let list: DiaryEntry[] = [];
    for (let t = 1; t <= 5; t += 1) list = appended(list, entry(t), 3);
    expect(list.map((e) => e.t)).toEqual([3, 4, 5]);
    const long = appended([], entry(1, 'error', `a\n  b ${'z'.repeat(400)}`));
    expect(long[0]?.w.startsWith('a b z')).toBe(true);
    expect(long[0]?.w).toHaveLength(160);
    expect(line('  один\tдва  ')).toBe('один два');
  });

  it('reads back only entries of the right shape', () => {
    expect(readEntries(null)).toEqual([]);
    expect(readEntries('{')).toEqual([]);
    expect(readEntries('{"a":1}')).toEqual([]);
    expect(readEntries(JSON.stringify([entry(1), { t: 'x' }, null]))).toEqual([entry(1)]);
  });

  it('says a press by its own words, and never writes a hero’s code', () => {
    expect(pressWords({ text: '  Бросить \n кость хитов ', kind: 'hit-die' })).toBe(
      'Бросить кость хитов [hit-die]',
    );
    expect(pressWords({ label: 'Закрыть', text: '×' })).toBe('Закрыть');
    expect(pressWords({ text: 'Финн', href: '#player-lighthouse-finn' })).toBe(
      'Финн → #player-lighthouse-finn',
    );
    expect(pressWords({ text: 'Код', href: '#hero-AAAAsecret' })).toBe('Код → #hero-…');
    expect(pressWords({ text: '', href: 'https://example.org/' })).toBe('(без слов)');
    expect(placeWords('#hero-AAAA~room')).toBe('карточка по коду героя');
    expect(placeWords('#player-lighthouse-finn~abc123')).toBe('#player-lighthouse-finn');
    expect(placeWords('')).toBe('#start');
  });

  it('counts the entries, the failures, and the first day', () => {
    expect(summary([])).toEqual({ count: 0, errors: 0, since: null });
    const list = [entry(10), entry(20, 'error'), entry(30, 'missing'), entry(40, 'note')];
    expect(summary(list)).toEqual({ count: 4, errors: 2, since: 10 });
  });

  it('is a file of its own kind, named by the day and the screen', () => {
    const now = new Date('2026-12-03T20:15:00Z');
    expect(diaryFile([entry(1)], { browser: 'x' }, now)).toEqual({
      kind: 'ltw-table-diary',
      version: 1,
      saved: '2026-12-03T20:15:00.000Z',
      device: { browser: 'x' },
      entries: [entry(1)],
    });
    expect(diaryFileName(now, 'dm')).toBe('дневник-2026-12-03-dm.json');
    expect(diaryFileName(now, '')).toBe('дневник-2026-12-03-start.json');
  });
});
