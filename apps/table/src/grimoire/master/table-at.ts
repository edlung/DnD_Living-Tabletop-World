import { leafKey } from '../../dm/find.ts';
import { eveningOn, evenings, journalOf } from '../../dm/journal.ts';
import { placeOf } from '../../dm/place.ts';
import { playedOf } from '../../dm/played.ts';
import { rehearsing } from '../../dm/rehearsal.ts';
import { store } from '../../html.ts';
import type { Campaign } from '../../data.ts';
import type { Desk } from './desk.ts';
import { leafAt, spreadOf } from './open-page.ts';
import { itemsOf, nextItem, pageHolding, type Item, type Words } from './script.ts';

/**
 * Where the game is: the step the table plays now, whatever page the master looks at. The ribbon keeps its
 * scene (`dm/place.ts`), here is the step in it, and the sentence of it when it goes on overleaf. A step
 * that was played gives way to the next one that waits.
 */
export interface TableAt extends Words {
  readonly index: number;
}
interface Kept extends Words {
  readonly leaf: string;
}
export type Mark = 'ribbon' | 'story';
const keyOf = (campaign: Campaign, mark: Mark): string => `${mark}step:${campaign.id}`;

/** Keeps the words a mark lies at: the table's step (`ribbon`), the page last read (`story`). */
export function keepWords(desk: Desk, mark: Mark, { i, a }: Words): void {
  const kept: Kept = { leaf: leafKey(leafAt(desk)), i, a };
  store.set(keyOf(desk.campaign, mark), kept);
}
export function wordsKept(desk: Desk, mark: Mark, index = desk.ui.index): Words | null {
  const kept = store.get<Kept | null>(keyOf(desk.campaign, mark), null);
  return kept && kept.leaf === leafKey(leafAt(desk, index)) ? { i: kept.i, a: kept.a } : null;
}

/** A game goes on: an evening, or the rehearsal of one. Otherwise the book is only read. */
export const playing = ({ campaign }: Desk): boolean =>
  eveningOn(journalOf(campaign)) || rehearsing(campaign.id);
/** Whether this book has been played at all. */
export const played = ({ campaign }: Desk): boolean => evenings(journalOf(campaign)).length > 0;

const waits = (item: Item, done: readonly number[]): boolean =>
  item.n !== null && !item.optional && !done.includes(item.n);

/** Where the game is, or where it stopped; null for a book nobody has played. */
export function tableAt(desk: Desk): TableAt | null {
  const { campaign, leaves } = desk;
  const index = placeOf(campaign, leaves, 'ribbon');
  if (index === null) return null;
  const items = itemsOf(campaign, leafAt(desk, index));
  const done = playedOf(campaign, items[0]?.page ?? '');
  const kept = wordsKept(desk, 'ribbon', index);
  const at = kept ? items[kept.i] : undefined;
  if (!kept || !at) return { index, i: done.length ? nextItem(items, done) : 0, a: 0 };
  if (at.n === null || !done.includes(at.n)) return { index, ...kept };
  const next = items.findIndex((item, i) => i > kept.i && waits(item, done));
  return next < 0 ? { index, ...kept } : { index, i: next, a: 0 };
}

/** Whether the game has gone past this step: for words that are read and never marked. */
export const passed = (desk: Desk, i: number, at: TableAt | null = tableAt(desk)): boolean =>
  at !== null && (at.index > desk.ui.index || (at.index === desk.ui.index && at.i > i));

/** Whether the open page holds the step the game is at, or the rest of it overleaf. */
export function here(desk: Desk, at: TableAt | null = tableAt(desk)): boolean {
  if (!at || at.index !== desk.ui.index) return false;
  const pages = spreadOf(desk, at.index);
  const page = pages[desk.ui.sub] ?? [];
  // Until its pages are laid out nobody knows which of them it is.
  return page.some((part) => part.i === at.i) || pageHolding(pages, at) < 0;
}
/** Whether the open page comes after the step the game is at. */
export function ahead(desk: Desk, at: TableAt | null = tableAt(desk)): boolean {
  if (!at || here(desk, at)) return false;
  if (at.index !== desk.ui.index) return desk.ui.index > at.index;
  return desk.ui.sub > pageHolding(spreadOf(desk, at.index), at);
}
/** The master looks at another page than the one that is played. */
export const elsewhere = (desk: Desk): boolean => playing(desk) && !here(desk);
