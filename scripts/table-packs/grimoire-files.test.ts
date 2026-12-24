import { expect, it } from 'vitest';

import { dressesOf } from './grimoire-files.ts';

it('puts every picture of a dress under its own book, and nothing else', () => {
  expect(
    dressesOf({
      'grimoire/art/table.webp': 'b',
      'grimoire/books/moon-pearl/cover.webp': 'c',
      'grimoire/books/moon-pearl/trip.webp': 'd',
      'grimoire/books/ash-tithe/cover.webp': 'e',
    }),
  ).toEqual({
    'moon-pearl': {
      'grimoire/books/moon-pearl/cover.webp': 'c',
      'grimoire/books/moon-pearl/trip.webp': 'd',
    },
    'ash-tithe': { 'grimoire/books/ash-tithe/cover.webp': 'e' },
  });
});
