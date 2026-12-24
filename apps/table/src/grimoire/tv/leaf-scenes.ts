import type { Campaign } from '../../data.ts';
import type { Look } from '../look.ts';

/** What the words of an evening name, and the paintings that go with them (`leaf.ts`). */
export const SCENES = ['Сцены', 'Побывали', 'Остановились'];
const MOST = 4;

export interface Line {
  readonly label: string;
  readonly words: string;
}
export const parted = (line: string): Line => {
  const at = line.indexOf(': ');
  return at < 0
    ? { label: '', words: line }
    : { label: line.slice(0, at), words: line.slice(at + 2) };
};

export interface Vignette {
  readonly names: readonly string[];
  readonly src: string;
  readonly last: boolean;
}

/** The first, the last and those between them that a leaf has room for. */
export function chosen<T>(all: readonly T[], most = MOST): readonly T[] {
  if (all.length <= most) return all;
  return Array.from(
    { length: most },
    (_, i) => all[Math.round((i * (all.length - 1)) / (most - 1))],
  ).filter((x): x is T => x !== undefined);
}

/** The paintings of the scenes named in the words; scenes played in one place share its painting. */
export function vignettes(
  campaign: Campaign,
  look: Pick<Look, 'plate' | 'plateOf' | 'place' | 'placeOfPage'>,
  lines: readonly string[],
): readonly Vignette[] {
  const named = lines
    .map(parted)
    .filter((line) => SCENES.includes(line.label))
    .flatMap((line) => line.words.split(' → '));
  const pages = campaign.chapters.flatMap((chapter) => chapter.pages);
  const found = new Map<string, string[]>();
  for (const name of new Set(named)) {
    const page = pages.find((x) => x.title === name);
    const src =
      page &&
      (look.plate(look.plateOf(page.key, 'read') ?? undefined) ??
        look.place(look.placeOfPage(page)));
    if (src) found.set(src, [...(found.get(src) ?? []), name]);
  }
  return chosen([...found]).map(([src, names], i, all) => ({
    src,
    names,
    last: i === all.length - 1,
  }));
}
