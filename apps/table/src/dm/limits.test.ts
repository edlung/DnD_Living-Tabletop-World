import { describe, expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import { includeLine, splitLimits } from './limits.ts';
import { sceneClues } from './scene-clues.ts';

describe('the title page’s lists', () => {
  it('takes the table’s agreements out from under the crosses', () => {
    const { never, agreed } = splitLimits([
      '12+: драки и ранения без подробностей.',
      'Спасброски от смерти в этой книге не бросают.',
      'Пауза, пропуск и смена описания доступны без объяснений.',
      'Перед первым вечером согласовать нежелательные темы.',
    ]);
    expect(never).toHaveLength(2);
    expect(agreed).toEqual([
      'Пауза, пропуск и смена описания доступны без объяснений.',
      'Перед первым вечером согласовать нежелательные темы.',
    ]);
    expect(splitLimits(undefined)).toEqual({ never: [], agreed: [] });
  });

  it('says the party in the table’s own words', () => {
    expect(includeLine('5 игрока + ведущий')).toBe('5 игроков и мастер');
    expect(includeLine('3 игроков + ведущий')).toBe('3 игрока и мастер');
    expect(includeLine('4 игрока и взрослый ведущий')).toBe('4 игрока и взрослый мастер');
    expect(includeLine('5 игрока + мастер')).toBe('5 игроков и мастер');
    expect(includeLine('4 игрока и взрослый мастер')).toBe('4 игрока и взрослый мастер');
    expect(includeLine('Аудитория 12+')).toBe('Аудитория 12+');
  });
});

describe('«Улики здесь» by the scene', () => {
  const page = (key: string, text: string, place = 'hall') => ({ key, title: key, text, place });
  const book = {
    clues: [
      { key: 'boots', name: 'Глина на сапогах', place: 'hall' },
      { key: 'letter', name: 'Письмо под печатью', place: 'hall' },
      { key: 'lantern', name: 'Фонарь на чердаке', place: 'attic' },
      { key: 'other', name: 'Чужая улика', place: 'hall' },
    ],
  } as unknown as Campaign;
  const chapter = {
    clues: ['boots', 'letter', 'lantern'],
    pages: [
      page('one', 'У очага сохнут сапоги; на них глину с берега видно сразу.'),
      page('two', 'Гонщица прячет письмо. Печать на нём красная.'),
      page('three', 'Тихий разговор у стойки.'),
    ],
  } as unknown as Campaign['chapters'][number];
  const at = (index: number) => {
    const p = chapter.pages[index];
    if (!p) throw new Error('no page');
    return sceneClues(book, chapter, p).map((c) => c.key);
  };

  it('gives a clue to the scenes that name it, in any form of its words', () => {
    expect(at(0)).toEqual(['boots']);
    expect(at(1)).toEqual(['letter']);
    expect(at(2)).toEqual([]);
  });

  it('keeps a clue no scene names with the scenes of its place', () => {
    const quiet = {
      ...chapter,
      pages: [page('attic', 'Под крышей темно.', 'attic'), ...chapter.pages],
    } as unknown as Campaign['chapters'][number];
    const first = quiet.pages[0];
    if (!first) throw new Error('no page');
    expect(sceneClues(book, quiet, first).map((c) => c.key)).toEqual(['lantern']);
  });
});
