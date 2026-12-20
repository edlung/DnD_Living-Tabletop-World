import { describe, expect, it } from 'vitest';

import type { Campaign, Chapter } from '../data.ts';
import { checkWays, callTitle, extrasText, optionName, waysOf } from './evening-extras.ts';
import { decisionFork, defeatFork, discoveryFork, forkTexts, refusalFork } from './forks.ts';

const chapter = (number: number, more: Partial<Chapter> = {}): Chapter => ({
  key: `c${String(number)}`,
  number,
  title: `Вечер ${String(number)}`,
  place: 'harbor',
  goal: '',
  readAloud: '',
  dmNote: '',
  people: [],
  clues: [],
  handouts: [],
  encounters: [],
  pages: [],
  ...more,
});

/** The least of a book the turns read. */
const book = {
  id: 'test',
  places: { harbor: { key: 'harbor', name: 'Фонарная Гавань' } },
  clues: [
    { key: 'plate', name: 'Пластина маршрута' },
    { key: 'log', name: 'Журнал пристани' },
  ],
  chapters: [chapter(1), chapter(2), chapter(3)],
  routes: {
    decision: 'Ставим у пульта очередь дежурных.',
    refusal: {
      choice: 'Откажемся чинить <Маяк>.',
      ending: 'Обе лодки доходят до берега.',
      followup: { location: 'harbor', choice: 'Провожаем две лодки.' },
    },
    discovery: {
      choice: 'Сверим ветер с пластиной.',
      clues: ['plate', 'gone'],
      inference: 'Правки перестали поступать.',
      ending: 'Передаём капитанам расхождение.',
      chapter: 2,
      followup: { location: 'nowhere', choice: 'Показываем обе линии.' },
    },
    defeat: {
      cost: 'Смотрители закрывают причал.',
      ending: 'Просим капитана следующей лодки.',
      chapter: 1,
      encounter: 'dock-keepers',
      followup: { location: 'harbor', choice: 'Вручаем наблюдения.' },
    },
  },
} as unknown as Campaign;

describe('the turns a book wrote beside its main road', () => {
  it('stand each on its own page, and nowhere else', () => {
    expect(refusalFork(book, 1).text).toContain('Если герои откажутся от дела');
    expect(refusalFork(book, 2).text).toBe('');
    expect(discoveryFork(book, 2).text).toContain('Правки перестали поступать.');
    expect(discoveryFork(book, 1).text).toBe('');
    expect(decisionFork(book, 3).text).toContain('Ставим у пульта очередь дежурных.');
    expect(decisionFork(book, 2).text).toBe('');
    expect(defeatFork(book, 'dock-keepers').text).toContain('Смотрители закрывают причал.');
    expect(defeatFork(book, 'last-guardian').text).toBe('');
  });

  it('name the place of the next step and the clues the book knows, and escape the book’s text', () => {
    const refusal = refusalFork(book, 1).text;
    expect(refusal).toContain('Провожаем две лодки.');
    expect(refusal).toContain('(Фонарная Гавань)');
    expect(refusal).toContain('&lt;Маяк&gt;');
    const found = discoveryFork(book, 2).text;
    expect(found).toContain('Пластина маршрута');
    expect(found).not.toContain('gone');
    // A place the book does not have is not named.
    expect(found).not.toContain('(');
  });

  it('are closed until asked for, and absent from a book without them', () => {
    expect(defeatFork(book, 'dock-keepers').text).toMatch(/^<details class="dm-note fork"/);
    expect(defeatFork(book, 'dock-keepers').text).not.toContain(' open');
    const bare = { ...book, routes: null } as unknown as Campaign;
    expect(
      refusalFork(bare, 1).text + discoveryFork(bare, 2).text + decisionFork(bare, 3).text,
    ).toBe('');
    expect(forkTexts(bare)).toEqual([]);
  });

  it('give the search their texts with the page each opens', () => {
    expect(forkTexts(book).map((t) => [t.chapter, t.ending])).toEqual([
      [1, false],
      [2, true],
      [1, false],
      [3, true],
    ]);
    expect(forkTexts(book)[2]?.text).toContain('Смотрители закрывают причал.');
  });
});

describe('what a pack says of an evening', () => {
  const check = {
    line: 'Сила (Атлетика) Сл 12 или Харизма (Убеждение) Сл 13.',
    options: [
      { check: { kind: 'skill', skill: 'athletics' }, dc: 12 },
      { check: { kind: 'skill', skill: 'persuasion' }, dc: 13 },
      { check: { kind: 'save', ability: 'dex' }, dc: 11 },
      { check: { kind: 'skill', skill: 'unknown-skill' }, dc: 10 },
    ],
  };

  it('names every way of a check the client can say aloud', () => {
    expect(optionName({ kind: 'skill', skill: 'athletics' })).toBe('Сила (Атлетика)');
    expect(optionName({ kind: 'ability', ability: 'wis' })).toBe('Мудрость');
    expect(optionName({ kind: 'save', ability: 'dex' })).toBe('Спасбросок: Ловкость');
    expect(optionName({ kind: 'skill', skill: 'nope' })).toBeNull();
    expect(waysOf(check)).toHaveLength(3);
    expect(waysOf(null)).toEqual([]);
  });

  it('shows several ways as rows with their own difficulty and call, one way as the wide button', () => {
    const rows = checkWays(check).text;
    expect(rows.match(/<li>/g)).toHaveLength(3);
    expect(rows.match(/class="check-way"/g)).toHaveLength(3);
    expect(rows).toContain('Сл&nbsp;13');
    expect(rows).toContain('data-kind="save"');
    const one = checkWays({
      line: '',
      options: [check.options[0] as (typeof check.options)[0]],
    }).text;
    expect(one).toContain('Позвать к броску на ТВ');
    expect(one).not.toContain('<li>');
    expect(checkWays({ line: 'Без бросков.' }).text).toBe('');
  });

  it('reads the call from the pressed button', () => {
    expect(callTitle({ kind: 'skill', skill: 'stealth' })).toBe('Ловкость (Скрытность)');
    expect(callTitle({ skill: 'stealth' })).toBe('Ловкость (Скрытность)');
    expect(callTitle({ kind: 'ability', ability: 'str' })).toBe('Сила');
    expect(callTitle({})).toBeNull();
  });

  it('gives the search the puzzle, the gains and the rest', () => {
    const full = chapter(1, {
      puzzle: { prompt: 'Что сравнить?', solution: 'Остывание пирога.', hints: ['След.'] },
      reward: ['Перемычка четырёх ветров'],
      rest: 'После спокойной ночи.',
    });
    expect(extrasText(full)).toBe(
      'Что сравнить? След. Остывание пирога. Перемычка четырёх ветров После спокойной ночи.',
    );
    expect(extrasText(chapter(2))).toBe('');
  });
});
