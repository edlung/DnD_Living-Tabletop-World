import type { Campaign, Foe, Person, Place } from '../data.ts';
import { kindName } from '../fight/stations.ts';
import { stemsIn } from './alike.ts';
import type { Field } from './types.ts';

/**
 * All that a story of the master's own can take from the library (ADR 0124): every painted place and
 * person, every kind of creature with its numbers, every board. Made by the pack builder beside
 * the books' index (`packs/pickings.json`), so a page of the pen opens one file and not fifty-five books; for a
 * shelf without that file the page makes the same from the books it can open.
 */
export interface PlacePick extends Omit<Place, 'key'> {
  readonly book: string;
  readonly key: string;
}
export interface PersonPick extends Pick<
  Person,
  'name' | 'look' | 'voice' | 'public' | 'img' | 'mini'
> {
  readonly book: string;
  readonly key: string;
}
export interface FoePick extends Foe {
  readonly book: string;
}
export interface FieldPick extends Field {
  readonly book: string;
  readonly key: string;
  /** The fight it was painted for, for the search. */
  readonly title: string;
}
export interface Pickings {
  readonly places: readonly PlacePick[];
  readonly people: readonly PersonPick[];
  readonly foes: readonly FoePick[];
  readonly fields: readonly FieldPick[];
}
export const NOTHING: Pickings = { places: [], people: [], foes: [], fields: [] };

/** What one book of the library lends. */
export function pickingsOf(
  book: Pick<Campaign, 'id' | 'places' | 'people' | 'encounters'>,
): Pickings {
  const foes = new Map<string, FoePick>();
  for (const encounter of book.encounters)
    for (const foe of Object.values(encounter.foes)) {
      const name = kindName(foe.name);
      if (foe.token && !foes.has(name))
        foes.set(name, {
          ...{ book: book.id, key: foe.key, name, description: foe.description },
          ...{ statBlock: foe.statBlock, token: foe.token },
        });
    }
  const fields = new Map<string, FieldPick>();
  for (const e of book.encounters) {
    if (!e.map || fields.has(e.map.src)) continue;
    const at = (side: string) =>
      e.combatants.filter((c) => c.side === side).map((c) => [c.position.x, c.position.y] as const);
    fields.set(e.map.src, {
      ...{ book: book.id, key: e.key, title: e.title },
      name: book.places[e.location]?.name ?? e.title,
      ...{ map: e.map, battlefield: e.battlefield },
      ...{ party: at('party'), foes: at('hostile') },
    });
  }
  return {
    places: Object.values(book.places).flatMap(({ key, name, description, img }) =>
      img ? [{ book: book.id, key, name, description, img }] : [],
    ),
    people: book.people.flatMap(({ key, name, look, voice, public: known, img, mini }) =>
      img && mini
        ? [
            {
              ...{ book: book.id, key, name, img, mini },
              ...(look ? { look } : {}),
              ...(voice ? { voice } : {}),
              ...(known ? { public: known } : {}),
            },
          ]
        : [],
    ),
    foes: [...foes.values()],
    fields: [...fields.values()],
  };
}
export const together = (all: readonly Pickings[]): Pickings => ({
  places: all.flatMap((x) => x.places),
  people: all.flatMap((x) => x.people),
  foes: all.flatMap((x) => x.foes),
  fields: all.flatMap((x) => x.fields),
});

/** What a search finds a thing by: its name first, then what is told of it. Folded once. */
type Any = PlacePick | PersonPick | FoePick | FieldPick;
const folded = new WeakMap<
  object,
  { readonly name: readonly string[]; readonly all: readonly string[] }
>();
export function wordsOf(one: Any): {
  readonly name: readonly string[];
  readonly all: readonly string[];
} {
  const had = folded.get(one);
  if (had) return had;
  const said = [
    one.name,
    'title' in one ? one.title : '',
    'description' in one ? one.description : '',
    'look' in one ? one.look : '',
    'public' in one ? one.public : '',
  ];
  const words = { name: stemsIn(one.name), all: stemsIn(said.filter(Boolean).join(' ')) };
  folded.set(one, words);
  return words;
}
