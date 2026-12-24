import type { Campaign, Encounter } from './data.ts';
import { recounted, tableDiffers } from './fight-recount.ts';
import { withStrangers } from './growth/strangers.ts';
import { classed, hasMagic } from './hero-class.ts';
import { givenName } from './hero-names.ts';
import { store } from './html.ts';
import { copyOf } from './dm/hero-health.ts';
import { MAX_LEVEL } from './levels.ts';
import { ownCode } from './own-code.ts';
import { isOwn, liftKept, MOST_AT_TABLE, ownAsHero, ownHeroes, worldOf } from './own-heroes.ts';
import { grownTo } from './risen.ts';
import { level } from './sheet.ts';
import { crowded, seated, toggled, twoMenOneWoman } from './who.ts';

export const partySizes = (campaign: Campaign): readonly number[] =>
  (campaign.parties ?? []).map((p) => p.size);

/** Everyone who could sit down: the book's heroes and the table's own behind them. */
const everyone = (campaign: Campaign): string[] =>
  campaign.roster?.map((hero) => hero.key) ?? [
    ...campaign.heroes.map((hero) => hero.key),
    ...ownHeroes(campaign.id).map((own) => own.key),
  ];

/**
 * The sizes the table can be: those the book is written for, and up to eight while there is somebody
 * of the table's own to take the seats beyond them (ADR 0122).
 */
export function tableSizes(campaign: Campaign): readonly number[] {
  const sizes = partySizes(campaign);
  const most = Math.max(0, ...sizes);
  const people = everyone(campaign);
  if (!most || !people.some(isOwn)) return sizes;
  const more = Math.min(MOST_AT_TABLE, people.length) - most;
  return [...sizes, ...Array.from({ length: Math.max(0, more) }, (_, i) => most + 1 + i)];
}

/** The size this device plays the book at: the DM's choice, else the book's own default. */
export function chosenSize(campaign: Campaign): number {
  const sizes = partySizes(campaign);
  const kept = store.get<number | null>(`party:${campaign.id}`, null);
  if (kept !== null && sizes.includes(kept)) return kept;
  // More than the book is written for, and those who made it so are gone: its largest table.
  if (kept !== null && kept > Math.max(...sizes)) return Math.max(...sizes);
  return campaign.defaultSize ?? campaign.heroes.length;
}

/** Seats these heroes, in the roster's order. */
export function seatAll(campaign: Campaign, who: readonly string[]): void {
  store.set(`party:${campaign.id}`, who.length);
  store.set(
    `who:${campaign.id}`,
    everyone(campaign).filter((key) => who.includes(key)),
  );
}

/** Another number at the table (`campaign` as it is played, `atTable`). */
export function chooseSize(campaign: Campaign, size: number): void {
  if (!tableSizes(campaign).includes(size)) return;
  const playing = campaign.heroes.map((hero) => hero.key);
  if (partySizes(campaign).includes(size) && !playing.some(isOwn)) {
    store.set(`party:${campaign.id}`, size);
    // The book's own heroes for it, whoever was picked before.
    store.set(`who:${campaign.id}`, null);
    return;
  }
  // Somebody's own hero stays, then whoever sits already; the table's own come before strangers.
  const all = everyone(campaign);
  const first = (list: readonly string[]) => [
    ...list.filter(isOwn),
    ...list.filter((key) => !isOwn(key)),
  ];
  const order = [...first(playing), ...first(all.filter((key) => !playing.includes(key)))];
  seatAll(campaign, order.slice(0, size));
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
  const kept = store.get<unknown>(`who:${campaign.id}`, null);
  if (Array.isArray(kept) && tableSizes(campaign).includes(kept.length)) {
    const picked = everyone(campaign).filter((key) => kept.includes(key));
    if (picked.length === kept.length) return picked;
  }
  return defaultParty(campaign, chosenSize(campaign));
}

/** Whether a press on this hero in «Кто играет» can be: the number must stay the book's. */
export const canToggle = (campaign: Campaign, key: string): boolean =>
  toggled(
    everyone(campaign),
    campaign.heroes.map((h) => h.key),
    key,
    tableSizes(campaign),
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
    everyone(campaign),
    campaign.heroes.map((h) => h.key),
    data['key'] ?? '',
    tableSizes(campaign),
  );
  if (next) seatAll(campaign, next);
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
 * How many levels above the book's own the table plays it: what the heroes brought with them, as long
 * as the master has not lowered them.
 */
export const liftOf = (campaign: Campaign): number =>
  Math.min(liftKept(campaign.id), chosenLevel(campaign) - baseLevel(campaign));

/** The largest party the book has fights for, when more sit down than it was written for. */
const nearest = (campaign: Campaign, size: number) =>
  campaign.parties?.find((p) => p.size === size) ??
  [...(campaign.parties ?? [])].sort((a, b) => b.size - a.size).find((p) => p.size < size);

/**
 * The book as this table plays it: its party's heroes at the table's level and the fights written
 * for that party.
 */
export function atTable(
  campaign: Campaign,
  who = chosenParty(campaign),
  at = chosenLevel(campaign),
): Campaign {
  const party = nearest(campaign, who.length);
  const magic = hasMagic(campaign);
  const world = worldOf(campaign);
  const lift = liftOf(campaign);
  const own = ownHeroes(campaign.id).map((one) => ({
    ...ownAsHero(campaign, one, world),
    code: ownCode(campaign, one),
  }));
  const written = [...campaign.heroes, ...own];
  // The class the DM chose for a hero (offline Stage 1680), before the level.
  const playing = (one: Campaign['heroes'][number]) => {
    const hero = one.own ? one : classed(campaign, one, magic);
    const grown = grownTo(hero, at, copyOf(campaign.id, hero.key)?.state.rises);
    return {
      ...grown,
      // The name the table gave the hero (offline Stage 1490); the book's own is kept beside it.
      name: givenName(campaign.id, hero.key) ?? hero.name,
      bookName: hero.bookName ?? hero.name,
      baseLevel: level(hero.sheet),
    };
  };
  // Everyone the book has, for «Кто играет»; the party in the book's order.
  const roster = written.map(playing);
  const heroes = party ? roster.filter((hero) => who.includes(hero.key)) : roster;
  // A fight's seats go to the heroes at the table, whoever the book wrote it with.
  const keys = heroes.map((hero) => hero.key);
  const seats = (fight: Encounter): Encounter => ({
    ...fight,
    combatants: crowded(
      seated(fight.combatants, keys),
      keys,
      fight.map?.grid ?? [fight.battlefield.width, fight.battlefield.height],
    ),
  });
  const fights = (party?.encounters ?? campaign.encounters).map(seats);
  // A class the DM chose changes the party: its fights are counted again for the heroes at the
  // table, at each fight's own level (offline Stage 1760).
  const base = written
    .filter((hero) => keys.includes(hero.key))
    .map((hero) => (hero.own ? hero : classed(campaign, hero, magic)));
  // A story of the master's own has no count but the table's: at the level the heroes are now.
  const higher = campaign.mine ? at - baseLevel(campaign) : lift;
  const encounters =
    campaign.mine || tableDiffers(base) || lift ? recounted(fights, base, higher) : fights;
  // A book for heroes who came higher than it begins rises with them (ADR 0122).
  const chapters = lift
    ? campaign.chapters.map((c) =>
        c.level ? { ...c, level: Math.min(MAX_LEVEL, c.level + lift) } : c,
      )
    : campaign.chapters;
  const growth = withStrangers(campaign.growth, campaign, ownHeroes(campaign.id));
  return {
    ...{ ...campaign, heroes, roster, encounters, chapters, magic },
    ...(growth ? { growth } : {}),
  };
}

/** The name the book itself gives a hero, whatever the table calls it. */
export const bookName = (campaign: Campaign, hero: string): string => {
  const found = campaign.heroes.find((h) => h.key === hero);
  return found?.bookName ?? found?.name ?? '';
};
