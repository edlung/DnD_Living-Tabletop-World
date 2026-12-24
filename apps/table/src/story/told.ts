import type { Campaign, Encounter } from '../data.ts';
import { bookOf } from '../groups.ts';
import { bareBook } from '../player/hero-code.ts';
import type { Slice } from './slice.ts';
import { wears } from './worn.ts';

/**
 * A story on a device that does not have it (ADR 0124): made of the library's own campaigns this device
 * can open (the binding, the heroes) and of what the master's book has told so far (`slice.ts`).
 */
const HEARD = 'ltw-told-story';
const KEPT = (id: string): string => `ltw-told-story:${id}`;

function lastTold(id: string): Slice | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEPT(id)) ?? 'null') as Slice | null;
  } catch {
    return null;
  }
}

/** Keeps what the book told; true when the screen has to be dressed anew. */
export function hearSlice(slice: Slice): boolean {
  try {
    sessionStorage.setItem(KEPT(slice.id), JSON.stringify(slice));
  } catch {
    // The next word says it again.
  }
  const dressed = wears(slice.id, slice.wears);
  window.dispatchEvent(new CustomEvent(HEARD, { detail: slice.id }));
  return dressed;
}
export function onTold(id: string, hear: () => void): () => void {
  const on = (event: Event) => {
    if ((event as CustomEvent<string>).detail === id) hear();
  };
  window.addEventListener(HEARD, on);
  return () => {
    window.removeEventListener(HEARD, on);
  };
}

type Open = (id: string) => Promise<Campaign>;
/** The words of a story round its heroes, in the binding of `wearing`. */
export function dressedAs(
  { id, title, wears: worn, from }: Pick<Slice, 'id' | 'title' | 'wears' | 'from'>,
  wearing: Campaign | null,
): Campaign {
  const bare = bareBook({
    ...{ id, title: title || 'История мастера' },
    ...{ accent: wearing?.accent ?? '#c9a45c', lettering: wearing?.lettering ?? '' },
  });
  const mine = { wears: worn, from };
  return wearing
    ? { ...bare, mine, materials: wearing.materials, ui: wearing.ui, cover: wearing.cover }
    : { ...bare, mine };
}

export async function toldStory(name: string, open: Open): Promise<Campaign> {
  const id = bookOf(name);
  const slice = lastTold(name) ?? lastTold(id);
  if (!slice) return dressedAs({ id: name, title: '', wears: '', from: '' }, null);
  wears(id, slice.wears);
  const [wearing, whose] = await Promise.all(
    [slice.wears, slice.from].map((book) => open(book).catch(() => null)),
  );
  const { night, person, letter, war, places } = slice;
  const heroes = whose?.heroes ?? [];
  const board: Encounter[] = war ? [{ ...war, trigger: '', combatants: [], foes: {} }] : [];
  return {
    ...dressedAs({ ...slice, id: name }, wearing ?? null),
    ...{ heroes, encounters: board },
    ...(slice.cover ? { cover: slice.cover } : {}),
    ...(whose?.noDeathSaves ? { noDeathSaves: true } : {}),
    parties: heroes.map((_, i) => ({
      size: i + 1,
      party: heroes.slice(0, i + 1).map((hero) => hero.key),
      encounters: board,
    })),
    defaultSize: Math.min(4, heroes.length),
    places: Object.fromEntries(places.map((place) => [place.key, place])),
    people: person ? [person] : [],
    chapters: night
      ? [
          {
            ...night,
            ...{ goal: '', readAloud: '', dmNote: '', people: [], clues: [], handouts: [] },
            ...{ encounters: [], pages: [] },
          },
        ]
      : [],
    handouts: letter ? [letter] : [],
  };
}
