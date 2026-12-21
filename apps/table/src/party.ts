import type { Campaign, Encounter } from './data.ts';
import { recounted, tableDiffers } from './fight-recount.ts';
import { classed, hasMagic } from './hero-class.ts';
import { givenName } from './hero-names.ts';
import { store } from './html.ts';
import { atLevel, MAX_LEVEL } from './levels.ts';
import { level } from './sheet.ts';
import { seated, toggled, twoMenOneWoman } from './who.ts';

/**
 * How many play at this table (offline Stage 1300). A pack carries every party size its campaign
 * is written for — the heroes of that table and its fights, balanced for them — and the DM picks
 * one; the choice is kept on the device beside the book's place.
 */
export interface Party {
  readonly size: number;
  readonly party: readonly string[];
  readonly encounters: readonly Encounter[];
}

export const partySizes = (campaign: Campaign): readonly number[] =>
  (campaign.parties ?? []).map((p) => p.size);

/** The size this device plays the book at: the DM's choice, else the book's own default. */
export function chosenSize(campaign: Campaign): number {
  const sizes = partySizes(campaign);
  const kept = store.get<number | null>(`party:${campaign.id}`, null);
  if (kept !== null && sizes.includes(kept)) return kept;
  return campaign.defaultSize ?? campaign.heroes.length;
}

export function chooseSize(campaign: Campaign, size: number): void {
  if (!partySizes(campaign).includes(size)) return;
  store.set(`party:${campaign.id}`, size);
  // Another number: the book's own heroes for it, whoever was picked before.
  store.set(`who:${campaign.id}`, null);
}

const listed = (campaign: Campaign) =>
  campaign.heroes.map((hero) => ({
    key: hero.key,
    gender: hero.gender,
    trade: hero.sheet.classes[0]?.classId ?? '',
  }));

/**
 * The heroes a book offers a table of `size` (offline Stage 1630): the party it is written for,
 * and for three — two men and a woman (`who.ts`).
 */
export function defaultParty(campaign: Campaign, size: number): string[] {
  const authored =
    campaign.parties?.find((p) => p.size === size)?.party ?? campaign.heroes.map((h) => h.key);
  return size === 3 ? twoMenOneWoman(listed(campaign), authored) : [...authored];
}

/** Who plays at this table: the DM's pick while it fits the book, else the book's offer. */
export function chosenParty(campaign: Campaign): string[] {
  const size = chosenSize(campaign);
  const kept = store.get<unknown>(`who:${campaign.id}`, null);
  const keys = campaign.heroes.map((hero) => hero.key);
  if (Array.isArray(kept) && kept.length === size && new Set(kept).size === size) {
    const picked = keys.filter((key) => kept.includes(key));
    if (picked.length === size) return picked;
  }
  return defaultParty(campaign, size);
}

/** Whether a press on this hero in «Кто играет» can be: the number must stay the book's. */
export const canToggle = (campaign: Campaign, key: string): boolean =>
  toggled(
    (campaign.roster ?? campaign.heroes).map((h) => h.key),
    campaign.heroes.map((h) => h.key),
    key,
    partySizes(campaign),
  ) !== null;

/**
 * The title page's presses on the party (`data-size`: another number; `data-key`: a hero in or
 * out). `campaign` is the book at the table (`atTable`), which knows its whole roster.
 */
export function pressParty(campaign: Campaign, data: DOMStringMap): void {
  if (data['size']) {
    chooseSize(campaign, Number(data['size']));
    return;
  }
  const next = toggled(
    (campaign.roster ?? campaign.heroes).map((h) => h.key),
    campaign.heroes.map((h) => h.key),
    data['key'] ?? '',
    partySizes(campaign),
  );
  if (!next) return;
  store.set(`party:${campaign.id}`, next.length);
  store.set(`who:${campaign.id}`, next);
}

/** The level the campaign's heroes are written at (offline Stage 1310). */
export const baseLevel = (campaign: Campaign): number =>
  campaign.heroes[0] ? (campaign.heroes[0].baseLevel ?? level(campaign.heroes[0].sheet)) : 1;

/** The level this table has reached: the DM's choice, never below the campaign's own. */
export function chosenLevel(campaign: Campaign): number {
  const kept = store.get<number | null>(`level:${campaign.id}`, null);
  const base = baseLevel(campaign);
  return kept === null ? base : Math.min(MAX_LEVEL, Math.max(base, kept));
}

export function chooseLevel(campaign: Campaign, value: number): void {
  store.set(`level:${campaign.id}`, Math.min(MAX_LEVEL, Math.max(baseLevel(campaign), value)));
}

/**
 * The book as this table plays it: its party's heroes at the table's level and the fights written
 * for that party.
 */
export function atTable(
  campaign: Campaign,
  who = chosenParty(campaign),
  at = chosenLevel(campaign),
): Campaign {
  const party = campaign.parties?.find((p) => p.size === who.length);
  const magic = hasMagic(campaign);
  // The class the DM chose for a hero (offline Stage 1680), before the level.
  const playing = (written: Campaign['heroes'][number]) => {
    const hero = classed(campaign, written, magic);
    return {
      ...hero,
      // The name the table gave the hero (offline Stage 1490); the book's own is kept beside it.
      name: givenName(campaign.id, hero.key) ?? hero.name,
      bookName: hero.bookName ?? hero.name,
      sheet: atLevel(hero.sheet, at),
      baseLevel: level(hero.sheet),
    };
  };
  // Everyone the book has, for «Кто играет»; the party in the book's order.
  const roster = campaign.heroes.map(playing);
  const heroes = party ? roster.filter((hero) => who.includes(hero.key)) : roster;
  // A fight's seats go to the heroes at the table, whoever the book wrote it with.
  const keys = heroes.map((hero) => hero.key);
  const written = (party?.encounters ?? campaign.encounters).map((fight) => ({
    ...fight,
    combatants: seated(fight.combatants, keys),
  }));
  // A class the DM chose changes the party: its fights are counted again for the heroes at the
  // table, at each fight's own level (offline Stage 1760).
  const own = campaign.heroes
    .filter((hero) => keys.includes(hero.key))
    .map((hero) => classed(campaign, hero, magic));
  const encounters = tableDiffers(own) ? recounted(written, own) : written;
  return { ...campaign, heroes, roster, encounters, magic };
}

/** The name the book itself gives a hero, whatever the table calls it. */
export const bookName = (campaign: Campaign, hero: string): string => {
  const found = campaign.heroes.find((h) => h.key === hero);
  return found?.bookName ?? found?.name ?? '';
};
