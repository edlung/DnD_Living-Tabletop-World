import type { Picture } from '../data.ts';
import { store } from '../html.ts';
import type { GrowthPath, HeroGrowth } from '../growth/types.ts';

/**
 * A hero painted and written for one player (ADR 0126), as this device knows them: the story, the two paths,
 * whether there is a figure. A face names such a hero as `studio/<id>`, so every code, phone and
 * table that passes a face on passes the hero on. The master's device also keeps what only the master
 * reads; a phone and a TV are never told of it.
 */
export const STUDIO = 'studio';
const ID = /^[0-9a-f]{32}$/;

/** What only the master reads, on the master's device. */
export interface OtherSide {
  /** What the person or the place of the hero's story has to do with them. */
  readonly bond: string;
  /** How the hero comes to be in the first scene. */
  readonly arrival: string;
  readonly beginning: string;
}
export interface StudioSheet {
  readonly id: string;
  /** The book the paths were written for: in another one they say nothing. */
  readonly book: string;
  readonly figure: boolean;
  readonly about: string;
  readonly story: string;
  readonly paths: readonly GrowthPath[];
  readonly mine?: OtherSide;
}

export const studioId = (face: { readonly book: string; readonly hero: string }): string | null =>
  face.book === STUDIO && ID.test(face.hero) ? face.hero : null;

const record = (x: unknown): Readonly<Record<string, unknown>> =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
const text = (x: unknown, most: number): string => (typeof x === 'string' ? x.slice(0, most) : '');
const prompts = (x: unknown): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(record(x)).flatMap(([scene, words]) =>
      /^[a-z0-9][a-z0-9-]{0,79}$/.test(scene) && typeof words === 'string'
        ? [[scene, words.slice(0, 600)]]
        : [],
    ),
  );

function readPath(value: unknown): GrowthPath | null {
  const v = record(value);
  const threads = Array.isArray(v['threads']) ? (v['threads'] as unknown[]) : [];
  const path: GrowthPath = {
    ...{ key: text(v['key'], 40), title: text(v['title'], 80), deed: text(v['deed'], 400) },
    ...{ skill: text(v['skill'], 80), effect: text(v['effect'], 600) },
    ...{ gift: text(v['gift'], 400), echo: text(v['echo'], 400) },
    threads: [text(threads[0], 700), text(threads[1], 700), text(threads[2], 700)],
    ...{ deedAt: prompts(v['deedAt']), skillAt: prompts(v['skillAt']) },
  };
  return /^[a-z][a-z0-9-]{1,39}$/.test(path.key) && path.title && path.deed && path.effect
    ? path
    : null;
}

/** A sheet read anew, whoever told of it: the studio, this device's store, a state file. */
export function readSheet(value: unknown): StudioSheet | null {
  const v = record(value);
  const { id, book } = v;
  if (typeof id !== 'string' || !ID.test(id)) return null;
  if (typeof book !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(book)) return null;
  const paths = (Array.isArray(v['paths']) ? (v['paths'] as unknown[]) : [])
    .slice(0, 2)
    .flatMap((x) => readPath(x) ?? []);
  const mine = record(v['mine']);
  return {
    ...{ id, book, figure: v['figure'] === true },
    ...{ about: text(v['about'], 600), story: text(v['story'], 2600) },
    paths: paths.length === 2 ? paths : [],
    ...(typeof mine['beginning'] === 'string'
      ? {
          mine: {
            ...{ bond: text(mine['bond'], 900), arrival: text(mine['arrival'], 900) },
            beginning: text(mine['beginning'], 900),
          },
        }
      : {}),
  };
}

export const sheetKey = (id: string): string => `studiohero:${id}`;
export const studioSheet = (id: string): StudioSheet | null =>
  readSheet(store.get<unknown>(sheetKey(id), null));

/** Keeps what was told; what the master's device knows more of stays when a plain word comes after it. */
export function keepSheet(sheet: StudioSheet): StudioSheet {
  const was = studioSheet(sheet.id);
  const same = was?.mine && !sheet.mine && was.paths.every((x, i) => x.key === sheet.paths[i]?.key);
  const next = same ? { ...sheet, mine: was.mine, paths: was.paths } : sheet;
  if (JSON.stringify(was) !== JSON.stringify(next)) store.set(sheetKey(sheet.id), next);
  return next;
}

/** The hero's paths where they were written for: everywhere else the hero has a tale (ADR 0123). */
export function wovenFor(
  face: { readonly book: string; readonly hero: string },
  book: string | undefined,
): HeroGrowth | null {
  const id = studioId(face);
  const sheet = id ? studioSheet(id) : null;
  const [first, second] = sheet?.paths ?? [];
  if (!sheet || !first || !second || sheet.book !== book) return null;
  return { beginning: sheet.mine?.beginning ?? '', paths: [first, second] };
}

const at = (id: string, name: string): string => `studio/v1/pictures/${id}/${name}.webp`;
export const facePicture = (id: string): Picture => ({
  src: at(id, 'face'),
  thumb: at(id, 'face.t'),
});
export const figurePicture = (id: string): Picture => ({ src: at(id, 'mini') });
/** A portrait still being chosen, by its number. */
export const tryPicture = (id: string, n: number): Picture => ({
  src: at(id, `p${String(n)}`),
  thumb: at(id, `p${String(n)}.t`),
});
