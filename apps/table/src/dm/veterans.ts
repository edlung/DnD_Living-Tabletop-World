import { armorClass, BUILDS } from '../builds/builds.ts';
import type { Campaign, Hero } from '../data.ts';
import { meetFaces } from '../faces.ts';
import { bookOf, groupName, groupOf, groupsOf } from '../groups.ts';
import { chosenPath, moveOf } from '../growth/rows.ts';
import { rowsOf } from '../growth/store.ts';
import { freshTale, taleOf } from '../growth/strangers.ts';
import { pairOf } from '../growth/types.ts';
import { shortName } from '../growth/words.ts';
import { buildFor, chosenBuild, unworn } from '../hero-class.ts';
import { STATE_PREFIX, store } from '../html.ts';
import {
  buildOf,
  keepOwnHero,
  MOST_AT_TABLE,
  ownAsHero,
  ownHeroes,
  setLift,
  type OwnHero,
} from '../own-heroes.ts';
import { grownTo } from '../risen.ts';
import { openBook, type ShelfBook } from '../packs/library.ts';
import { atTable, baseLevel, chosenLevel, chooseLevel, partySizes, seatAll } from '../party.ts';
import type { Lasting } from '../player/hero-state.ts';
import { NAME_MAX, NOTE_MAX, type Found } from '../player/purse.ts';
import { LASTING_MAX, type HeroCopy } from '../remote/kept.ts';
import { copyKey, copyOf, type Copy } from './hero-health.ts';
import { evenings, journalOf } from './journal.ts';

/**
 * Heroes who go on to the next book (ADR 0122): the tables this device led, who sat at each, and what
 * they bring — a level, a purse, finds, notes, and what their paths and their words to each other
 * left them. The table they come from stays as it was.
 */
export interface PastTable {
  readonly id: string;
  readonly title: string;
  /** The group's name, when the book has more than one. */
  readonly group: string;
  readonly evenings: number;
  readonly last: number;
}

/** Tables that played at least an evening of another book on this shelf, the latest first. */
export function pastTables(here: string, books: readonly ShelfBook[]): PastTable[] {
  const prefix = `${STATE_PREFIX}journal:`;
  const ids: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) ids.push(key.slice(prefix.length));
    }
  } catch {
    return [];
  }
  return ids
    .flatMap((id) => {
      const book = books.find((x) => x.id === bookOf(id));
      const held = evenings(journalOf({ id }));
      if (!book || !held.length || bookOf(id) === bookOf(here)) return [];
      const groups = groupsOf(book.id);
      const group = groups.length > 1 ? groups.find((x) => x.n === groupOf(id)) : undefined;
      return [
        {
          ...{ id, title: book.title, group: group ? groupName(group) : '' },
          ...{ evenings: held.length, last: held.at(-1)?.at(-1)?.at ?? 0 },
        },
      ];
    })
    .sort((a, b) => b.last - a.last);
}

export interface Veteran {
  readonly hero: Hero;
  readonly own: Omit<OwnHero, 'key'>;
  /** What comes along; the hit points are counted where they arrive. */
  readonly state: Partial<HeroCopy>;
}
/** Who comes from one table; `campaign.heroes` are those who sat there last. */
export interface Company {
  readonly table: PastTable;
  readonly campaign: Campaign;
  readonly level: number;
  readonly heroes: readonly Veteran[];
}

/** What a hero's path left them: the technique, or its echo once it was handed on (ADR 0114). */
function fromPaths(campaign: Campaign, key: string, coming: readonly string[]): Lasting[] {
  const { growth } = campaign;
  if (!growth) return [];
  const rows = rowsOf(campaign);
  const row = rows.heroes[key];
  const path = chosenPath(growth, key, row);
  const words = Object.entries(rows.pacts).flatMap(([pair, pact]) => {
    const both = pairOf(pair);
    const text = growth.pacts[pair];
    if (!text || !pact.kept || !both.includes(key) || !both.every((x) => coming.includes(x)))
      return [];
    const other = both[0] === key ? both[1] : both[0];
    const move = moveOf(text, pact);
    return [{ title: move.title, text: `Вместе: ${shortName(campaign, other)}. ${move.effect}` }];
  });
  return [
    ...(path ? [{ title: path.skill, text: row?.gift ? path.echo : path.effect }] : []),
    ...words,
  ];
}

/** Words by which a book speaks to its player: that errand stays in the book («Ты пришла…»). */
const SPOKEN =
  /(^|[^а-яё])(ты|теб[яе]|тобой|тво[йяёию]|твои(х|м|ми)|тво(его|ей|ём|им)|вы|вас|вам|вами|ваш[а-яё]*)(?![а-яё])/i;

/** How a hero looks and what they do: the first two sentences of the book's words about them. */
export const portraitOf = (description: string): string =>
  (description.match(/[^.!?…]+[.!?…]+[»"]?\s*/g) ?? [description])
    .slice(0, 2)
    .filter((sentence) => !SPOKEN.test(sentence))
    .join('')
    .trim();

/** The hero's things from the book, written down as finds; what a class gives, the next book gives. */
function things(hero: Hero): Found[] {
  return hero.items
    .filter((item) => !/-gear-(armor|shield)$/.test(item.key) && !/КД/.test(item.description))
    .map((item, i) => ({
      ...{ id: `was-${String(i)}`, name: item.name.slice(0, NAME_MAX) },
      ...(item.description && item.description !== item.name
        ? { note: unworn(item.description).slice(0, NOTE_MAX) }
        : {}),
    }));
}

function veteran(campaign: Campaign, table: PastTable, hero: Hero): Veteran {
  const build =
    hero.own?.build ??
    chosenBuild(campaign.id, hero.key) ??
    buildOf(hero) ??
    buildFor('fighter', hero.description);
  const made = BUILDS[build];
  const shield = made ? hero.sheet.armorClass >= armorClass(made, true) : false;
  const was = copyOf(campaign.id, hero.key)?.state;
  // A story gone through is behind them: the next book begins another one (ADR 0123).
  const walked = hero.own && rowsOf(campaign).heroes[hero.key]?.deeds;
  const about = was?.about ?? portraitOf(hero.description);
  const lasting = [
    ...(was?.lasting ?? []).map(({ title, text }) => ({ title, text })),
    ...fromPaths(
      campaign,
      hero.key,
      campaign.heroes.map((x) => x.key),
    ),
  ].slice(-LASTING_MAX);
  const found = [...things(hero), ...(was?.found ?? [])].map((thing, i) => ({
    ...thing,
    id: `came-${String(i)}`,
  }));
  return {
    hero,
    own: {
      ...{ name: hero.name, build },
      ...(made && shield !== made.shield ? { shield } : {}),
      ...(hero.own && !walked ? { tale: taleOf(hero.own).id } : {}),
      // A hero of a master's own story has the face from the campaign they were taken from (ADR 0124).
      face: hero.own?.face ?? {
        book: campaign.mine?.from ?? bookOf(campaign.id),
        hero: hero.key,
      },
      came: {
        ...{ campaign: campaign.id, title: table.title },
        ...{ hero: hero.key, evenings: table.evenings },
      },
    },
    state: {
      ...(about ? { about } : {}),
      ...(was?.coins ? { coins: was.coins } : {}),
      ...(found.length ? { found } : {}),
      ...(was?.notes ? { notes: was.notes } : {}),
      ...(lasting.length ? { lasting } : {}),
      ...(was?.rises ? { rises: was.rises } : {}),
    },
  };
}

/** Who sat at a table, as they left it. */
export async function companyOf(table: PastTable): Promise<Company> {
  const book = await openBook(table.id);
  await meetFaces(ownHeroes(table.id).map((own) => own.face)).catch(() => undefined);
  const campaign = atTable(book);
  // Everyone who ever sat there, whoever happened to be away at the end.
  const sat = new Set(journalOf(campaign).flatMap((line) => line.party ?? []));
  const roster = campaign.roster ?? campaign.heroes;
  const heroes = roster.filter((hero) => campaign.heroes.includes(hero) || sat.has(hero.key));
  return {
    ...{ table, campaign, level: chosenLevel(campaign) },
    heroes: heroes.map((hero) => veteran(campaign, table, hero)),
  };
}

/** Writes down what a hero of the table's own has: their words, a purse, finds, what stays from before. */
export function keepBelongings(
  campaign: Campaign,
  key: string,
  state: Partial<HeroCopy>,
  now = Date.now(),
): void {
  const own = ownHeroes(campaign.id).find((x) => x.key === key);
  if (!own) return;
  const level = chosenLevel(campaign);
  const was = copyOf(campaign.id, key);
  const rises = state.rises ?? was?.state.rises;
  const { max } = grownTo(ownAsHero(campaign, own), level, rises).sheet.hitPoints;
  const copy: Copy = {
    ...{ level, at: Math.max(now, (was?.at ?? 0) + 1) },
    state: { ...{ hp: max, max, slots: [] }, ...was?.state, ...state },
    ...(was && was.by !== 'book' ? {} : { by: 'book' as const }),
  };
  store.set(copyKey(campaign.id, key), copy);
}

/** Whether the table may rise with whoever comes: nobody has played this book here yet. */
export const fresh = (campaign: Campaign): boolean => !evenings(journalOf(campaign)).length;

/**
 * Seats the heroes who come at this table (`campaign` as the pack wrote it), and lifts the book to
 * their level when it has not begun. Called again, a hero who came before is brought anew, not twice.
 */
export function bring(campaign: Campaign, company: Company, who: readonly string[]): string[] {
  const coming = company.heroes
    .filter(({ hero }) => who.includes(hero.key))
    .slice(0, MOST_AT_TABLE);
  const keys = coming.map(({ own, hero }) => {
    const before = ownHeroes(campaign.id).find(
      (x) => x.came?.campaign === company.table.id && x.came.hero === hero.key,
    );
    const others = ownHeroes(campaign.id).filter((x) => x !== before);
    const last = hero.own && taleOf(hero.own);
    return keepOwnHero(campaign.id, {
      ...own,
      tale: before?.tale ?? own.tale ?? freshTale(others, last),
      ...(before ? { key: before.key } : {}),
    });
  });
  if (fresh(campaign)) {
    const base = baseLevel(campaign);
    chooseLevel(campaign, Math.max(base, company.level));
    setLift(campaign.id, company.level - base);
  }
  coming.forEach(({ state }, i) => {
    keepBelongings(campaign, keys[i] ?? '', state);
  });
  // A book for five takes four who came and one of its own.
  const least = Math.min(...partySizes(campaign));
  const book = campaign.heroes.map((hero) => hero.key).slice(0, Math.max(0, least - keys.length));
  seatAll(campaign, [...book, ...keys]);
  return keys;
}
