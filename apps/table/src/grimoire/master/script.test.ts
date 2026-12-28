import { describe, expect, it } from 'vitest';

import type { Campaign } from '../../data.ts';
import {
  asksLine,
  itemsOf,
  layOut,
  lengthOf,
  nextItem,
  pageHolding,
  partOf,
  sentences,
  type Item,
} from './script.ts';

const page = {
  key: 'yard-1',
  title: 'Двор',
  place: 'yard',
  readAloud: 'Дождь идёт. Колесо скрипит.',
  text: '',
  steps: [
    {
      kind: 'talk',
      person: 'rada',
      line: '«Проходите. Садитесь».',
      topics: [{ ask: 'Кто вы?', say: '«Рада».' }],
    },
    { kind: 'do', when: 'Все сели.', text: 'Раздайте кружки. Спросите о дороге! Ждите ответа.' },
    { kind: 'clue', clue: 'rings' },
  ],
};
const campaign = {
  id: 'book',
  world: {},
  people: [{ key: 'rada', name: 'Рада Лис' }],
  heroes: [],
  places: {},
  clues: [{ key: 'rings', name: 'Три кольца' }],
  handouts: [],
  chapters: [
    {
      key: 'one',
      number: 1,
      readAloud: 'Начало.',
      ending: 'Конец.',
      consequences: [{ if: 'Если ушли', then: 'Двор пуст.' }],
      steps: [{ kind: 'end', bridge: 'Идём.' }],
      pages: [page],
    },
  ],
} as unknown as Campaign;

describe("the story's spread", () => {
  it('numbers steps as the table keeps them: the words read aloud are the first', () => {
    const items = itemsOf(campaign, { kind: 'scene', chapter: 1, page: 0 });
    expect(items.map((x) => [x.kind, x.n, x.label])).toEqual([
      ['aloud', 0, ''],
      ['talk', 1, 'Рада Лис'],
      ['do', 2, ''],
      ['clue', 3, 'Три кольца'],
    ]);
    // An opening's read-aloud is not a step: its script begins with nought.
    expect(itemsOf(campaign, { kind: 'chapter', chapter: 1 }).map((x) => x.n)).toEqual([null, 0]);
    expect(itemsOf(campaign, { kind: 'ending', chapter: 1 }).map((x) => x.kind)).toEqual([
      'aloud',
      'turn',
    ]);
  });

  it('goes to the first step that was not played', () => {
    const items = itemsOf(campaign, { kind: 'scene', chapter: 1, page: 0 });
    expect(nextItem(items, [])).toBe(0);
    expect(nextItem(items, [0, 1])).toBe(2);
    expect(nextItem(items, [0, 1, 2, 3])).toBe(3);
  });

  it('is not called back by a step the table went past', () => {
    const items = itemsOf(campaign, { kind: 'scene', chapter: 1, page: 0 });
    expect(nextItem(items, [2])).toBe(3);
    // Words that wait for their moment say nothing of how far the evening has come.
    const waits = items.map((item, i) => (i === 2 ? { ...item, optional: true } : item));
    expect(nextItem(waits, [2])).toBe(0);
    expect(nextItem(waits, [0, 2])).toBe(1);
    expect(nextItem(waits, [0, 1])).toBe(3);
  });

  it('puts what they will ask in one line with one stop, statements too', () => {
    expect(asksLine(campaign, ['Кто вы?', 'Что здесь было?'])).toBe(
      'Спросят: кто вы; что здесь было.',
    );
    expect(asksLine(campaign, ['Вы за них расписались.', 'Отзовите подпись сейчас.'])).toBe(
      'Спросят: вы за них расписались; отзовите подпись сейчас.',
    );
    expect(asksLine(campaign, ['Прикажите им!', 'Мы обещаем…', 'Где он?'])).toBe(
      'Спросят: прикажите им!; мы обещаем…; где он.',
    );
    // The line takes no stop after a mark that closes it, and leaves three dots alone.
    expect(asksLine(campaign, ['Где он?', 'Прикажите им!'])).toBe('Спросят: где он; прикажите им!');
    expect(asksLine(campaign, ['Мы обещаем…'])).toBe('Спросят: мы обещаем…');
    expect(asksLine(campaign, ['Мы обещаем...'])).toBe('Спросят: мы обещаем...');
    // Only the last sentence of a question loses its mark.
    expect(
      asksLine(campaign, ['Вот листы. Мы видели их у столба.', 'А жители? Им есть куда идти?']),
    ).toBe('Спросят: вот листы. Мы видели их у столба; а жители? Им есть куда идти.');
    // Names stand as the book wrote them, inside a question and at its head.
    expect(asksLine(campaign, ['Вы подозреваете Раду?', 'Рада здесь?'])).toBe(
      'Спросят: вы подозреваете Раду; Рада здесь.',
    );
    expect(asksLine(campaign, [])).toBe('');
    const items = itemsOf(campaign, { kind: 'scene', chapter: 1, page: 0 });
    expect(items[1]?.passages.at(-1)).toEqual({ as: 'asks', text: 'Спросят: кто вы.' });
  });

  it('cuts only between sentences', () => {
    expect(sentences('Раз. «Два!» Три… четыре. Сл 12. Пять')).toEqual([
      'Раз.',
      '«Два!»',
      'Три… четыре.',
      'Сл 12.',
      'Пять',
    ]);
  });

  it('keeps every sentence once and in order, whatever the page', () => {
    const items = itemsOf(campaign, { kind: 'scene', chapter: 1, page: 0 });
    const said = (list: readonly Item['passages'][]) =>
      list
        .flat()
        .map((p) => p.text)
        .join(' ');
    const all = said(items.map((x) => x.passages));
    for (const room of [30, 55, 90, 400]) {
      const pages = layOut(items, room, room - 8, ({ i, a, b }) => {
        const item = items[i];
        return item
          ? 6 + partOf(item, { i, a, b }).reduce((sum, p) => sum + p.text.length, 0) / 2
          : 0;
      });
      const shown = pages.flat().map((part) => {
        const item = items[part.i];
        return item ? partOf(item, part) : [];
      });
      expect(said(shown)).toBe(all);
      expect(pages.every((list) => list.length > 0)).toBe(true);
    }
    expect(items.map(lengthOf)).toEqual([2, 3, 4, 0]);
  });

  it('finds the page that holds a sentence, however the pages were laid out', () => {
    const narrow = [[{ i: 0, a: 0, b: 2 }], [{ i: 0, a: 2, b: 5 }], [{ i: 1, a: 0, b: 1 }]];
    const wide = [
      [
        { i: 0, a: 0, b: 5 },
        { i: 1, a: 0, b: 1 },
      ],
    ];
    expect(pageHolding(narrow, { i: 0, a: 0 })).toBe(0);
    expect(pageHolding(narrow, { i: 0, a: 2 })).toBe(1);
    expect(pageHolding(narrow, { i: 0, a: 4 })).toBe(1);
    expect(pageHolding(wide, { i: 0, a: 2 })).toBe(0);
    expect(pageHolding(narrow, { i: 1, a: 0 })).toBe(2);
    expect(pageHolding(narrow, { i: 2, a: 0 })).toBe(-1);
  });
});
