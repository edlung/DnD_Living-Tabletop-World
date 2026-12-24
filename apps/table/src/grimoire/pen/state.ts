import type { Campaign } from '../../data.ts';
import { activeFight } from '../../dm/fight-store.ts';
import { leavesOf, type Leaf } from '../../dm/leaves.ts';
import { atTable } from '../../party.ts';
import { asCampaign } from '../../story/bind.ts';
import { follow } from '../../story/follow.ts';
import { keepOwnBook, ownBook } from '../../story/keep.ts';
import type { Night, OwnBook, Scene } from '../../story/types.ts';
import { leafAt, type Desk } from '../master/desk.ts';

/**
 * The pen over a story of the master's own (ADR 0124): which line it is at, and what is being taken from
 * the library. The words themselves live in the story (`story/keep.ts`), kept as they are written.
 */
export type Wanted = 'place' | 'person' | 'field' | 'foe';
export interface Pick {
  readonly what: Wanted;
  /**
   * Whose it will be: a field of the story («scene:s-2:place»), a line, a place whose picture alone is
   * changed («place:p-1:img»), or '' for the story itself.
   */
  readonly into: string;
  words: string;
  /** How many are shown. */
  most: number;
}
/** The pen is at the place itself, not at a line. */
export const WHERE = 'where';
export interface Pen {
  /** The line whose own page lies on the right. */
  line: string | null;
  pick: Pick | null;
}
const MARK = (id: string): string => `grimoire:pen:${id}`;
/** The pen lies ready in this window: a story just begun, or left in the middle of a word. */
export function penReady(campaign: Campaign): Pen | null {
  if (!campaign.mine || !ownBook(campaign.id)) return null;
  try {
    return sessionStorage.getItem(MARK(campaign.id)) === 'up' ? { line: null, pick: null } : null;
  } catch {
    return null;
  }
}
export function keepPen(id: string, up: boolean): void {
  try {
    if (up) sessionStorage.setItem(MARK(id), 'up');
    else sessionStorage.removeItem(MARK(id));
  } catch {
    // The next opening begins with the pen laid down.
  }
}

export const storyOf = (desk: Desk): OwnBook | null => ownBook(desk.campaign.id);
/** The story when it is being written; null while it is read or played. */
export const writing = (desk: Desk): OwnBook | null => (desk.ui.pen ? storyOf(desk) : null);

export const nightAt = (desk: Desk, book: OwnBook, leaf: Leaf = leafAt(desk)): Night | undefined =>
  'chapter' in leaf ? book.nights[leaf.chapter - 1] : undefined;
export const sceneAt = (desk: Desk, book: OwnBook, leaf: Leaf = leafAt(desk)): Scene | undefined =>
  leaf.kind === 'scene' ? nightAt(desk, book, leaf)?.scenes[leaf.page] : undefined;

/** The story the open pages were made of: what is kept while a word is being written is not on them yet. */
const made = new WeakMap<Campaign, OwnBook>();
export function begun(desk: Desk): void {
  const book = storyOf(desk);
  if (book) made.set(desk.campaign, book);
}

/** The open book made anew from the story, in place: every page holds the same campaign. */
export function remake(desk: Desk): void {
  const book = storyOf(desk);
  if (!book) return;
  const { campaign } = desk;
  const fresh = atTable({ ...asCampaign(book), id: campaign.id });
  for (const key of Object.keys(campaign))
    if (!(key in fresh)) Reflect.deleteProperty(campaign, key);
  Object.assign(campaign, fresh);
  (desk.leaves as Leaf[]).splice(0, desk.leaves.length, ...leavesOf(fresh));
  desk.pages.clear();
  made.set(campaign, book);
}

/**
 * Writes the story anew. The open page stays the same spread of the story, wherever the change moved it.
 * False: the browser had no room.
 */
export function rewrite(desk: Desk, next: OwnBook): boolean {
  const now = storyOf(desk);
  if (!now) return false;
  if (now === next) return true;
  const leaf = leafAt(desk);
  const at = sceneAt(desk, now, leaf)?.key ?? nightAt(desk, now, leaf)?.key;
  if (!keepOwnBook(next)) return false;
  follow(made.get(desk.campaign) ?? now, next);
  remake(desk);
  const same = desk.leaves.findIndex(
    (x) =>
      x.kind === leaf.kind && (sceneAt(desk, next, x)?.key ?? nightAt(desk, next, x)?.key) === at,
  );
  if (at !== undefined && same >= 0) desk.ui.index = same;
  else desk.ui.index = Math.min(desk.ui.index, desk.leaves.length - 1);
  desk.ui.sub = 0;
  return true;
}

/** The spread of a scene or an evening by its key. */
export const leafOf = (desk: Desk, book: OwnBook, key: string): number =>
  desk.leaves.findIndex((leaf) =>
    leaf.kind === 'scene'
      ? sceneAt(desk, book, leaf)?.key === key
      : leaf.kind === 'chapter' && nightAt(desk, book, leaf)?.key === key,
  );

/** Whether a fight of these lines goes on now: its board is not taken away from under it. */
export function atWar(desk: Desk, lines: readonly string[]): boolean {
  const on = activeFight(desk.campaign, null)?.encounter;
  return on !== undefined && lines.includes(on);
}
