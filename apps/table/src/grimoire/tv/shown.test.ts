import { afterAll, describe, expect, it, vi } from 'vitest';

import type { Campaign } from '../../data.ts';
import type { TvView } from '../../link.ts';
import type { Look } from '../look.ts';

// The dress of the table looks for its pictures beside the page.
vi.stubGlobal('document', { baseURI: 'http://localhost/' });
const { NOTHING, remember } = await import('./setting.ts');
const { tableWords } = await import('./words.ts');
afterAll(() => {
  vi.unstubAllGlobals();
});

const book = {
  title: 'Книга',
  places: { mill: { key: 'mill', name: 'Мельница' } },
  heroes: [],
  people: [],
  items: { lamp: { key: 'lamp', name: 'Лампа Марка', img: { src: 'lamp.webp' } } },
  clues: [
    { key: 'false-seal', name: 'Поддельная печать', img: { src: 'find-false-seal.webp' } },
    { key: 'rumour', name: 'Слух' },
  ],
} as unknown as Campaign;
const look = { plate: () => null, place: (key: string) => `${key}.webp` } as unknown as Look;
const item = (key: string): TvView => ({ kind: 'item', item: key });
const words = (view: TvView): string =>
  tableWords(book, look, view, { call: null, thrown: null, named: false, seq: 0 }).text;

describe('a thing shown to the table (ADR 0129)', () => {
  const mill = remember(book, look, NOTHING, { kind: 'scene', place: 'mill' });

  it('is looked at from near by, and stays beside the scene when the story goes on', () => {
    const shown = remember(book, look, mill, item('false-seal'));
    expect(shown).toMatchObject({ near: 'find-false-seal.webp', found: 'find-false-seal.webp' });
    expect(shown.painting).toBe('mill.webp');
    expect(remember(book, look, shown, { kind: 'scene', place: 'mill' })).toMatchObject({
      painting: 'mill.webp',
      found: 'find-false-seal.webp',
    });
  });

  it('changes nothing on the table where the book has no picture of it', () => {
    expect(remember(book, look, mill, item('rumour'))).toEqual(mill);
    expect(remember(book, look, mill, item('unknown'))).toEqual(mill);
  });

  it('is called by its name, but a find is only looked at: its name may say what it means', () => {
    expect(words(item('lamp'))).toContain('Лампа Марка');
    expect(words(item('false-seal'))).not.toContain('печать');
  });
});
