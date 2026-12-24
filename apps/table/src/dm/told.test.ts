import { describe, expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import { readScreenState } from '../remote/screen.ts';
import type { JournalLine } from './journal.ts';
import {
  outcomePages,
  row,
  TOLD_CHARS,
  TOLD_LINES,
  toldLast,
  toldStory,
  toldTonight,
} from './told.ts';

const M = 60_000;
const day = Date.UTC(2026, 11, 2, 18);
const book = {
  id: 'test',
  title: 'Маяк Между Ветрами',
  places: { harbor: { name: 'Гавань' }, pier: { name: 'Пристань' } },
  heroes: [
    { key: 'finn', name: 'Финн' },
    { key: 'tess', name: 'Тэс' },
  ],
  chapters: [
    {
      number: 1,
      title: 'Погасшая звезда',
      place: 'harbor',
      pages: [{ place: 'harbor' }, { place: 'pier' }, { place: 'nowhere' }],
    },
  ],
} as unknown as Campaign;

const scene = (at: number, page: number, name: string): JournalLine => ({
  at,
  kind: 'scene',
  text: `Вечер первый · ${name}`,
  leaf: `scene:1:${String(page)}`,
  chapter: 1,
});
const evening: JournalLine[] = [
  { at: day, kind: 'scene', text: 'Вечер первый', leaf: 'chapter:1', chapter: 1 },
  scene(day + 5 * M, 0, 'Праздник фонарей'),
  { at: day + 20 * M, kind: 'tv', text: 'На ТВ: Гавань' },
  { at: day + 30 * M, kind: 'roll', text: 'Финн: Внимательность — 17' },
  { at: day + 40 * M, kind: 'fight', text: 'Бой «Смотрители причала» начат' },
  {
    at: day + 70 * M,
    kind: 'fight',
    text: 'Бой «Смотрители причала» окончен: раундов 3, пали: Тэс',
  },
  { at: day + 75 * M, kind: 'note', text: 'Лис знает про ключ — не говорить игрокам' },
  scene(day + 80 * M, 1, 'Тихая пристань'),
  scene(day + 100 * M, 0, 'Праздник фонарей'),
  scene(day + 150 * M, 1, 'Тихая пристань'),
];

describe('what the table is told of its evenings', () => {
  it('remembers the level the heroes rose to, unless the master thought again', () => {
    const up = (at: number, bright: string): JournalLine => ({
      at: day + at * M,
      kind: 'note',
      text: 'Герои поднялись: 4-й уровень',
      bright,
    });
    const rose = [...evening, up(160, 'up:герои поднялись на 4-й уровень')];
    expect(toldTonight(book, rose).lines).toContain('Запомнится: герои поднялись на 4-й уровень');
    const back = [...rose, up(161, '-up:герои поднялись на 4-й уровень')];
    expect(toldTonight(book, back).lines.join(' ')).not.toContain('поднялись');
  });

  it('tells «в прошлый раз»: where it went, whom it fought, where it stopped', () => {
    expect(toldLast(book, evening)).toEqual({
      kind: 'told',
      mark: 'last',
      title: 'Вечер первый · Погасшая звезда',
      place: 'pier',
      lines: [
        'Побывали: Праздник фонарей',
        'Бои: Смотрители причала',
        'Остановились: Тихая пристань',
      ],
      heroes: ['finn', 'tess'],
    });
  });

  it('never tells the DM’s notes, the fallen or a roll’s number', () => {
    for (const told of [
      toldLast(book, evening),
      toldTonight(book, evening),
      toldStory(book, evening),
    ]) {
      const words = [told.title, ...told.lines].join(' ');
      expect(words).not.toContain('Лис');
      expect(words).not.toContain('пали');
      expect(words).not.toContain('17');
    }
  });

  it('tells an evening’s end: the time, the scenes once each, the fights, the dice', () => {
    expect(toldTonight(book, evening).lines).toEqual([
      'За столом: 2 ч 30 мин · бросков: 1',
      'Сцены: Праздник фонарей → Тихая пристань',
      'Бои: Смотрители причала',
    ]);
    // A try of a few minutes says no time; an evening of an opening only has nothing to tell.
    expect(toldTonight(book, evening.slice(0, 2)).lines).toEqual(['Сцены: Праздник фонарей']);
    expect(toldTonight(book, evening.slice(0, 1)).lines).toEqual([]);
    expect(toldLast(book, evening.slice(0, 1)).lines).toEqual([]);
  });

  it('tells the whole story with its evenings and heroes', () => {
    const second = evening.map((line) => ({ ...line, at: line.at + 7 * 24 * 60 * M }));
    expect(toldStory(book, [...evening, ...second])).toEqual({
      kind: 'told',
      mark: 'story',
      title: 'Маяк Между Ветрами',
      place: null,
      lines: [
        'Вечеров за столом: 2',
        'Времени в игре: 5 ч 00 мин',
        'Сцен: 2',
        'Боёв: 1',
        'Бросков на столе: 2',
        'Герои: Финн, Тэс',
      ],
      heroes: ['finn', 'tess'],
    });
    // A book with no fight and no dice says nothing of them.
    expect(toldStory(book, evening.slice(0, 2)).lines).toEqual([
      'Вечеров за столом: 1',
      'Сцен: 1',
      'Герои: Финн, Тэс',
    ]);
  });

  it('falls back to the book when a scene’s place or chapter is not the book’s', () => {
    expect(toldLast(book, [scene(day, 2, 'Нигде')]).place).toBe('harbor');
    const lost = toldLast(book, [{ ...scene(day, 0, 'Чужая'), chapter: 9 }]);
    expect(lost.title).toBe('Маяк Между Ветрами');
    expect(lost.place).toBeNull();
  });

  it('keeps the words short enough for the TV and the relay', () => {
    const long = Array.from({ length: 9 }, (_, i) =>
      scene(day + i * M, 0, `${'Очень длинное название сцены '.repeat(8)}${String(i)}`),
    );
    const told = toldTonight(book, long);
    expect(told.lines.length).toBeLessThanOrEqual(TOLD_LINES);
    for (const line of told.lines) expect(line.length).toBeLessThanOrEqual(TOLD_CHARS);
  });
});

describe('the whole evening, not its last scenes (playtest finding 13)', () => {
  const names = [
    'Двор',
    'Общий зал',
    'Конюшня',
    'Погреб',
    'Чердак',
    'Колодец',
    'Ворота',
    'Крыльцо',
  ];
  const long: JournalLine[] = [
    ...names.map((name, i) => scene(day + i * 20 * M, 0, name)),
    { at: day + 170 * M, kind: 'note', text: 'Стол нашёл улику: Печать', bright: 'clue:Печать' },
    { at: day + 171 * M, kind: 'note', text: 'Стол нашёл улику: Нож', bright: 'clue:Нож' },
    { at: day + 172 * M, kind: 'note', text: 'Отметка снята: улика «Нож»', bright: '-clue:Нож' },
    {
      at: day + 173 * M,
      kind: 'roll',
      text: 'Финн: Атака — 25',
      bright: 'Финн — двадцатка на кости (Атака)',
    },
    {
      at: day + 175 * M,
      kind: 'fight',
      text: 'Бой «Двор» окончен: раундов 4',
      bright: 'Тэс — с 0 хитов снова на ногах',
    },
    {
      at: day + 178 * M,
      kind: 'note',
      text: 'Чем кончилось: Вальд бежал',
      bright: 'end:Вальд бежал',
    },
    { at: day + 180 * M, kind: 'end', text: 'Вечер закончен' },
  ];

  it('tells every scene, the clues found, how it ended and the moments', () => {
    expect(toldTonight(book, long).lines).toEqual([
      'За столом: 3 ч 00 мин · бросков: 1',
      `Сцены: ${names.join(' → ')}`,
      'Бои: Двор',
      'Улики: Печать',
      'Чем кончилось: Вальд бежал',
      'Запомнится: Финн — двадцатка на кости (Атака); Тэс — с 0 хитов снова на ногах',
    ]);
    expect(toldLast(book, long).lines).toEqual([
      `Побывали: ${names.slice(0, -1).join(' → ')}`,
      'Бои: Двор',
      'Нашли: Печать',
      'Чем кончилось: Вальд бежал',
      'Остановились: Крыльцо',
    ]);
  });

  it('puts «…» in the middle of a row that does not fit, keeping its ends', () => {
    expect(row(['а', 'б', 'в'], ', ', 20)).toBe('а, б, в');
    const cut = row(names, ' → ', 40);
    expect(cut.length).toBeLessThanOrEqual(40);
    expect(cut.startsWith('Двор → ')).toBe(true);
    expect(cut.endsWith(' → Крыльцо')).toBe(true);
    expect(cut).toContain(' → … → ');
  });
});

describe('the words on a far screen', () => {
  const state = (view: unknown) => ({ campaign: 'test', seq: 3, call: null, view });

  it('are read as sent', () => {
    const view = toldLast(book, evening);
    expect(readScreenState(JSON.parse(JSON.stringify(state(view))), 'test')?.view).toEqual(view);
  });

  it('are refused when not words the book would send', () => {
    const view = toldLast(book, evening);
    for (const bad of [
      { ...view, mark: 'secret' },
      { ...view, title: 7 },
      { ...view, lines: 'Бои' },
      { ...view, lines: [...view.lines, 5] },
      { ...view, lines: Array.from({ length: TOLD_LINES + 1 }, () => 'строка') },
      { ...view, place: 9 },
    ])
      expect(readScreenState(state(bad), 'test')).toBeNull();
    const cut = readScreenState(state({ ...view, title: 'я'.repeat(400) }), 'test')?.view;
    expect(cut?.kind === 'told' && cut.title.length).toBe(TOLD_CHARS);
  });
});

it('offers every outcome in full on bounded TV pages without private notes', () => {
  const choices = ['А'.repeat(89), 'Б'.repeat(90), 'В'.repeat(91), 'Остров '.repeat(90).trim()];
  const lines: JournalLine[] = choices.map((s, i) => ({
    at: day + i,
    kind: 'note',
    text: 'Тайна',
    bright: 'end:' + s,
  }));
  const pages = outcomePages(book, lines);
  expect(pages.length).toBeGreaterThan(1);
  const joined = pages.flatMap((p) => p.lines).join(' ');
  for (const c of choices) expect(joined).toContain(c);
  for (const p of pages) {
    expect(p.lines.length).toBeLessThanOrEqual(TOLD_LINES);
    expect(p.lines.every((l) => l.length <= TOLD_CHARS)).toBe(true);
  }
  expect(joined).not.toContain('Тайна');
});
