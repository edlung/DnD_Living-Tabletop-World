import { describe, expect, it } from 'vitest';

import type { Campaign } from '../../data.ts';
import { itemsOf, layOut, lengthOf, nextItem, partOf, sentences, type Item } from './script.ts';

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
  people: [{ key: 'rada', name: 'Рада Лис' }],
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
});
