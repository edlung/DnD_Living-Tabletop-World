import { describe, expect, it } from 'vitest';

import { pathsIn, resolvePaths } from './paths.ts';

describe('picture paths in a book', () => {
  const book = {
    cover: { src: 'img/cover.webp', thumb: 'img/cover.t.webp' },
    ui: { 'dice-d20': 'ui/dice-d20.webp' },
    chapters: [{ text: 'Смотрите img/cover.webp на столе', note: 'book.json' }],
    count: 3,
    none: null,
  };

  it('turns every whole-string path into an address and leaves running text alone', () => {
    const resolved = resolvePaths(book, (path) => `blob:${path}`);
    expect(resolved.cover).toEqual({ src: 'blob:img/cover.webp', thumb: 'blob:img/cover.t.webp' });
    expect(resolved.ui['dice-d20']).toBe('blob:ui/dice-d20.webp');
    expect(resolved.chapters[0]).toEqual(book.chapters[0]);
    expect(resolved.count).toBe(3);
    expect(resolved.none).toBeNull();
    expect(book.cover.src).toBe('img/cover.webp');
  });

  it('lists the pictures a book names', () => {
    expect([...pathsIn(book)].sort()).toEqual([
      'img/cover.t.webp',
      'img/cover.webp',
      'ui/dice-d20.webp',
    ]);
  });
});
