import { part, readRows } from '../growth/rows.ts';
import type { Growth, GrowthRows } from '../growth/types.ts';
import { sendKept, sendTell } from './relay.ts';

/**
 * A hero's path between the player's card and the DM's book (ADR 0114), over the relay's own two
 * roads: the card's kept state goes to the book, the book's word to the cards. The relay reads
 * neither and needs no change; a book or a card of an older release drops what it does not know (a
 * kept state without hit points, a word of an unknown kind). Both sides read every record anew
 * and keep the newest of each.
 */
export interface HeardGrowth {
  readonly hero: string;
  readonly rows: GrowthRows;
}

/** What a card sends: the kept state's envelope with the path in place of the state. */
export interface CardGrowth {
  readonly v: 1;
  readonly campaign: string;
  readonly hero: string;
  readonly level: number;
  readonly at: number;
  readonly state: { readonly growth: GrowthRows };
}

/** The book's word of a path: `tell` with this kind. */
export const GROWTH_WORD = 'growth';

/** The relay takes 16 KiB from a card and 4 KiB from a book; the envelope needs some of it. */
const FROM_CARD = 12_000;
const FROM_BOOK = 3_500;

const bytes = (value: unknown): number => new TextEncoder().encode(JSON.stringify(value)).length;

/** The records in as few messages as fit; one record always fits by itself. */
export function parcels(rows: GrowthRows, limit: number): GrowthRows[] {
  const single: GrowthRows[] = [
    ...Object.entries(rows.heroes).map(([key, row]) => ({ heroes: { [key]: row }, pacts: {} })),
    ...Object.entries(rows.pacts).map(([key, row]) => ({ heroes: {}, pacts: { [key]: row } })),
  ];
  const out: GrowthRows[] = [];
  for (const one of single) {
    const last = out[out.length - 1];
    const joined = last && {
      heroes: { ...last.heroes, ...one.heroes },
      pacts: { ...last.pacts, ...one.pacts },
    };
    if (joined && bytes(joined) <= limit) out[out.length - 1] = joined;
    else out.push(one);
  }
  return out;
}

const record = (x: unknown): Record<string, unknown> | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;

/** A card's path in a message of the `kept` kind, or null when the message is something else. */
export function readHeardGrowth(
  value: unknown,
  campaign: string,
  growth: Growth,
  heroes: readonly string[],
  now: number = Date.now(),
): HeardGrowth | null {
  const m = record(value);
  const told = record(record(m?.['state'])?.['growth']);
  const hero = m?.['hero'];
  if (!told || m?.['v'] !== 1 || m['campaign'] !== campaign) return null;
  if (typeof hero !== 'string' || !heroes.includes(hero)) return null;
  // A card speaks for its own hero and the hero's pairs only.
  return { hero, rows: part(readRows(growth, told, now), hero) };
}

/**
 * The card's path to the book, whole: the book answers with what it has newer. Answers whether a
 * book heard all of it; an empty path is sent too — it asks for the book's copy.
 */
export async function sendGrowth(
  room: string,
  campaign: string,
  hero: string,
  level: number,
  rows: GrowthRows,
): Promise<boolean> {
  const mine = parcels(part(rows, hero), FROM_CARD);
  for (const growth of mine.length ? mine : [{ heroes: {}, pacts: {} }]) {
    const at = Math.max(
      0,
      ...Object.values(growth.heroes).map((row) => row.at),
      ...Object.values(growth.pacts).map((row) => row.at),
    );
    const heard = await sendKept(room, { v: 1, campaign, hero, level, at, state: { growth } });
    if (!heard) return false;
  }
  return true;
}

/** The book's newer records to one hero's card. */
export async function tellGrowth(
  room: string,
  campaign: string,
  hero: string,
  rows: GrowthRows,
): Promise<void> {
  for (const growth of parcels(part(rows, hero), FROM_BOOK))
    await sendTell(room, {
      v: 1,
      campaign,
      kind: GROWTH_WORD,
      to: hero,
      body: { heroes: growth.heroes, pacts: growth.pacts },
    });
}
