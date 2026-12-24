import type { Campaign, Clue, Place } from '../../data.ts';
import { marksOf } from '../../dm/path.ts';

/** The lists of «Находки» and «Мир», apart from their pages: what stands in them and in what order. */
interface Night {
  /** 0: finds no evening of the book names. */
  readonly n: number;
  readonly title: string;
  readonly clues: readonly Clue[];
}

export function nightsOf(campaign: Campaign): readonly Night[] {
  const placed = new Set<string>();
  const nights = campaign.chapters.map((chapter) => {
    const clues = campaign.clues.filter((c) => chapter.clues.includes(c.key) && !placed.has(c.key));
    for (const clue of clues) placed.add(clue.key);
    return { n: chapter.number, title: chapter.title, clues };
  });
  const others = campaign.clues.filter((clue) => !placed.has(clue.key));
  return [...nights, { n: 0, title: 'Когда придётся', clues: others }].filter(
    (x) => x.clues.length,
  );
}

/** «Найдено 3 из 14», or '' for a book without finds. */
export function foundLine(campaign: Campaign): string {
  const count = marksOf(campaign).found.filter((key) =>
    campaign.clues.some((clue) => clue.key === key),
  ).length;
  return campaign.clues.length ? `${String(count)} из ${String(campaign.clues.length)}` : '';
}

/** The places of the map in its order, then what has a picture but no mark on it. */
export function keyed(campaign: Campaign): readonly Place[] {
  const pinned = (campaign.worldMap?.pins ?? [])
    .map((pin) => campaign.places[pin.place])
    .filter((place): place is Place => Boolean(place));
  const others = Object.values(campaign.places).filter((x) => x.img && !pinned.includes(x));
  return [...pinned, ...others];
}
