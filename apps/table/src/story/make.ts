import type { Campaign, Hero } from '../data.ts';
import type { Binding, OwnBook } from './types.ts';

/** A story begun (ADR 0124): a name, the binding of one campaign, the heroes of one, an evening with a scene. */
export const bindingOf = (book: Campaign, genre = ''): Binding => ({
  book: book.id,
  genre,
  audience: book.audience ?? '',
  ...{ accent: book.accent, lettering: book.lettering },
  ...{ materials: book.materials, ui: book.ui, cover: book.cover },
});

/** The heroes as their own book wrote them, without what ties them to its story. */
export const companyOf = (book: Campaign): OwnBook['company'] => ({
  book: book.id,
  gentle: book.noDeathSaves === true,
  heroes: book.heroes.map(
    ({ key, name, description, sheet, img, mini, weapons, spells, items, code, gender }): Hero => ({
      ...{ key, name, description, sheet, img, mini, weapons, spells, items },
      ...(code ? { code } : {}),
      ...(gender ? { gender } : {}),
    }),
  ),
});

export const newId = (now = Date.now(), chance = Math.random()): string =>
  `mine-${now.toString(36)}${Math.floor(chance * 1296)
    .toString(36)
    .padStart(2, '0')}`;

export function newStory(
  title: string,
  binding: Binding,
  company: OwnBook['company'],
  now = Date.now(),
): OwnBook {
  return {
    ...{ v: 1, id: newId(now), title: title.trim() || 'Моя история', pitch: '' },
    ...{ binding, company, places: [], people: [] },
    nights: [
      {
        ...{ key: 'n-1', title: '', place: '', aloud: '', goal: '', note: '', end: '' },
        scenes: [{ key: 's-2', title: '', place: '', aloud: '', lines: [], end: '' }],
      },
    ],
    ...{ next: 3, made: now, changed: now },
  };
}
