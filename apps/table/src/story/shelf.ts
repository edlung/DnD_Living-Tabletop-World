import { shelfOf, type ShelfEntry } from '../packs/shelf.ts';
import { coverOfStory } from './bind.ts';
import type { OwnBook } from './types.ts';

/** A story as the bookcase shows it: a book among the others. */
export function shelfOfStory(own: OwnBook): ShelfEntry {
  const { binding, company, nights } = own;
  return {
    ...shelfOf(
      {
        ...{ id: own.id, title: own.title, brief: { intent: own.pitch } },
        ...{ accent: binding.accent, lettering: binding.lettering, materials: binding.materials },
        cover: coverOfStory(own),
        heroes: company.heroes,
      },
      String(own.changed),
    ),
    // So many evenings are written; the shelf counts them as a book's own words.
    duration: nights.length === 1 ? 'Один вечер' : `${String(nights.length)} вечеров`,
    sizes: company.heroes.map((_, i) => i + 1),
  };
}
