import type { Campaign, Encounter, Person, Picture, Place } from '../data.ts';
import type { TvView } from '../link.ts';
import { readPerson, readPicture, readPlace } from './read.ts';
import { isStoryId, LONG, SHORT } from './types.ts';

/**
 * What a screen of another device is told of a story it does not have (ADR 0124): whose binding it wears,
 * whose heroes go, and the one thing that lies on the table now: its place, a face, a letter, a
 * board. Nothing that was not shown travels, so a far screen cannot tell what is still to come.
 */
export interface Slice {
  readonly id: string;
  readonly title: string;
  /** The campaign whose binding it wears, and the one its heroes come from. */
  readonly wears: string;
  readonly from: string;
  readonly night?: {
    readonly key: string;
    readonly number: number;
    readonly title: string;
    readonly place: string;
  };
  /** What lies on the table before the first word. */
  readonly cover?: Picture;
  readonly places: readonly Place[];
  readonly person?: Person;
  readonly letter?: { readonly key: string; readonly title: string; readonly text: string };
  readonly war?: Pick<Encounter, 'key' | 'title' | 'location' | 'battlefield' | 'map'>;
}

const seen = (place: Place): Place => ({ ...place, description: '' });

export function sliceOf(campaign: Campaign, view: TvView): Slice | null {
  if (!campaign.mine) return null;
  const { wears, from } = campaign.mine;
  const night =
    view.kind === 'title' ? campaign.chapters.find((c) => c.number === view.chapter) : undefined;
  const war =
    view.kind === 'fight'
      ? campaign.encounters.find(
          (e) => e.key === view.fight.encounter || view.fight.encounter.endsWith(`~${e.key}`),
        )
      : undefined;
  const at =
    view.kind === 'scene' || view.kind === 'told'
      ? view.place
      : (night?.place ?? war?.location ?? null);
  const person =
    view.kind === 'portrait' ? campaign.people.find((x) => x.key === view.person) : undefined;
  const letter =
    view.kind === 'handout' ? campaign.handouts.find((x) => x.key === view.handout) : undefined;
  const place = at ? campaign.places[at] : undefined;
  return {
    ...{ id: campaign.id, title: campaign.title, wears, from },
    ...(campaign.cover && view.kind === 'cover' ? { cover: campaign.cover } : {}),
    ...(night
      ? { night: { key: night.key, number: night.number, title: night.title, place: night.place } }
      : {}),
    places: place ? [seen(place)] : [],
    ...(person
      ? { person: { key: person.key, name: person.name, img: person.img, mini: person.mini } }
      : {}),
    ...(letter ? { letter } : {}),
    ...(war
      ? {
          war: {
            ...{ key: war.key, title: war.title, location: war.location },
            ...{ battlefield: war.battlefield, map: war.map },
          },
        }
      : {}),
  };
}

type Bag = Readonly<Record<string, unknown>>;
const bag = (x: unknown): Bag | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Bag) : null;
const text = (x: unknown, most: number): string => (typeof x === 'string' ? x.slice(0, most) : '');
const BOOK = /^[a-z0-9][a-z0-9-]{0,63}$/;
const whole = (x: unknown, max: number): number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max ? x : 0;

/** The far screen's side: every field read anew. */
export function readSlice(value: unknown, id: string): Slice | null {
  const s = bag(value);
  const [wears, from] = [text(s?.['wears'], 64), text(s?.['from'], 64)];
  if (s?.['id'] !== id || !isStoryId(id) || !BOOK.test(wears) || !BOOK.test(from)) return null;
  const cover = readPicture(s['cover']);
  const night = bag(s['night']);
  const letter = bag(s['letter']);
  const person = readPerson(s['person']);
  const war = bag(s['war']);
  const ground = bag(war?.['battlefield']);
  const map = bag(war?.['map']);
  const picture = readPicture(map);
  const grid = Array.isArray(map?.['grid']) ? (map['grid'] as unknown[]) : [];
  const [w, h] = [whole(grid[0], 60), whole(grid[1], 60)];
  return {
    ...{ id, title: text(s['title'], SHORT), wears, from },
    ...(cover ? { cover } : {}),
    ...(night
      ? {
          night: {
            ...{ key: text(night['key'], SHORT), title: text(night['title'], SHORT) },
            ...{ number: whole(night['number'], 999), place: text(night['place'], SHORT) },
          },
        }
      : {}),
    places: (Array.isArray(s['places']) ? (s['places'] as unknown[]) : [])
      .slice(0, 3)
      .flatMap((one) => readPlace(one) ?? []),
    ...(person ? { person } : {}),
    ...(letter
      ? {
          letter: {
            key: text(letter['key'], SHORT),
            title: text(letter['title'], SHORT),
            text: text(letter['text'], LONG),
          },
        }
      : {}),
    ...(war && picture && w && h
      ? {
          war: {
            ...{ key: text(war['key'], SHORT), title: text(war['title'], SHORT) },
            location: text(war['location'], SHORT),
            battlefield: {
              width: whole(ground?.['width'], 60) || w,
              height: whole(ground?.['height'], 60) || h,
            },
            map: { ...picture, grid: [w, h] as const },
          },
        }
      : {}),
  };
}
