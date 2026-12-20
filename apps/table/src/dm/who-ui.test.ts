import { describe, expect, it } from 'vitest';

import type { Campaign } from '../data.ts';
import { shelfOf } from '../packs/shelf.ts';
import { howMany } from './who-ui.ts';

const book = (solo: boolean, sizes: readonly number[], at: number) =>
  ({
    id: 'b',
    title: 'Книга',
    ...(solo ? { solo: true } : {}),
    brief: { partySize: at },
    heroes: Array.from({ length: at }, (_, i) => ({ key: `h${String(i)}`, name: 'Г', img: null })),
    parties: sizes.map((size) => ({ size, party: [], encounters: [] })),
  }) as unknown as Campaign;

describe('how many sit at the table', () => {
  it('offers the party sizes of a book for a company', () => {
    const { text } = howMany(book(false, [3, 4], 4));
    expect(text).toContain('Сколько игроков за столом');
    expect(text).toContain('data-size="4" aria-pressed="true"');
    expect(text).not.toContain('Спутник');
  });

  it('says one player and asks about the companion in a book for one (ADR 0115)', () => {
    const { text } = howMany(book(true, [1, 2], 2));
    expect(text).toContain('Один игрок и мастер');
    expect(text).toContain('data-size="2" aria-pressed="true">Идёт рядом');
    expect(text).toContain('data-size="1" aria-pressed="false">Без спутника');
    expect(text).not.toContain('Сколько игроков');
  });

  it('asks one player or three, and about the companion only for one', () => {
    const three = howMany(book(true, [1, 2, 3], 3)).text;
    expect(three).toContain('data-size="2" aria-pressed="false">Один');
    expect(three).toContain('data-size="3" aria-pressed="true">Трое');
    expect(three).not.toContain('Спутник');
    const alone = howMany(book(true, [1, 2, 3], 1)).text;
    expect(alone).toContain('data-size="1" aria-pressed="true">Один');
    expect(alone).toContain('data-size="2" aria-pressed="false">Идёт рядом');
  });

  it('puts a book for one on the shelf under one player, never under two', () => {
    const shelf = (solo: boolean) => shelfOf(book(solo, [1, 2], 2), 'v').sizes;
    expect(shelf(true)).toEqual([1]);
    expect(shelfOf(book(true, [1, 2, 3], 3), 'v').sizes).toEqual([1, 3]);
    expect(shelf(false)).toEqual([1, 2]);
  });
});
