import { describe, expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import { buildIndex, fold, leafKey, search } from './find.ts';
import { leavesOf } from './leaves.ts';

const page = (key: string, title: string, text: string) => ({
  key,
  title,
  readAloud: '',
  text,
  place: 'harbour',
});

/** The least of a book the search reads. */
const book = {
  id: 'test',
  title: 'Тест',
  chapters: [
    {
      key: 'c1',
      number: 1,
      title: 'Огни гавани',
      place: 'harbour',
      goal: 'Найти пропавший ёлочный фонарь',
      readAloud: '',
      dmNote: '',
      people: [],
      clues: [],
      handouts: [],
      encounters: [],
      ending: 'Фонарь возвращается на маяк.',
      pages: [
        page('p1', 'Пристань', 'Старый Ильер чинит сеть.'),
        page('p2', 'Маяк', 'Наверху холодно.'),
      ],
    },
  ],
  people: [
    { key: 'ilyer', name: 'Ильер', look: 'седой рыбак', img: null, mini: null },
    { key: 'runa', name: 'Руна', public: 'смотрительница маяка', img: null, mini: null },
  ],
  places: {
    harbour: { key: 'harbour', name: 'Фонарная Гавань', description: 'Пристань и маяк', img: null },
  },
  heroes: [],
  encounters: [],
  clues: [{ key: 'key', name: 'Латунный ключ', appearance: 'с птицей на кольце' }],
  handouts: [{ key: 'h', title: 'Записка Руны', text: 'Жду у маяка в полночь.' }],
} as unknown as Campaign;

describe('search in the DM’s book (offline Stage 1370)', () => {
  const leaves = leavesOf(book);

  it('ranks a title that starts with the query first and opens the right spread', () => {
    const index = buildIndex(book, leaves, {});
    const hits = search(index, 'маяк');
    expect(hits[0]?.entry).toMatchObject({
      kind: 'scene',
      title: 'Маяк',
      where: 'Вечер первый · сцена 2',
    });
    expect(leaves[hits[0]?.entry.leaf ?? -1]).toEqual({ kind: 'scene', chapter: 1, page: 1 });
    expect(hits.map((h) => h.entry.kind)).toEqual(
      expect.arrayContaining(['evening', 'person', 'place', 'handout']),
    );
  });

  it('ignores case and «ё», and cuts a snippet round the match', () => {
    const index = buildIndex(book, leaves, {});
    const [hit] = search(index, 'ЕЛОЧНЫЙ');
    expect(hit?.entry.kind).toBe('evening');
    expect(hit?.match).toBe('ёлочный');
    expect(fold('  Ёж  и\tЛИСА ')).toBe('еж и лиса');
  });

  it('finds people with their card’s key and clues with theirs', () => {
    const index = buildIndex(book, leaves, {});
    expect(search(index, 'рыбак')[0]?.entry).toMatchObject({ kind: 'person', key: 'ilyer' });
    expect(search(index, 'птиц')[0]?.entry).toMatchObject({ kind: 'clue', key: 'key' });
  });

  it('finds the DM’s notes on their spread, and nothing under two letters', () => {
    const scene = leaves.findIndex((l) => l.kind === 'scene' && l.page === 0);
    const leaf = leaves[scene];
    if (!leaf) throw new Error('no scene');
    const index = buildIndex(book, leaves, { [leafKey(leaf)]: 'Стол решил плыть ночью' });
    expect(search(index, 'ночью')[0]?.entry).toMatchObject({
      kind: 'note',
      leaf: scene,
      where: 'Вечер первый · Пристань',
    });
    expect(search(index, 'н')).toEqual([]);
  });

  it('keys a spread’s note by what it is, not by its place in the book', () => {
    expect(leafKey({ kind: 'scene', chapter: 2, page: 3 })).toBe('scene:2:3');
    expect(leafKey({ kind: 'fight', encounter: 'ambush' })).toBe('fight:ambush');
    expect(leafKey({ kind: 'world' })).toBe('world');
  });
});

it('finds the actual reference and the effect of a condition', () => {
  const entries = buildIndex(book, leavesOf(book), {});
  expect(search(entries, 'спасброски от смерти').some((x) => x.entry.kind === 'rule')).toBe(true);
  expect(
    search(entries, 'Парализован').some(
      (x) => x.entry.kind === 'rule' && x.entry.text.includes('скорость'),
    ),
  ).toBe(true);
});
