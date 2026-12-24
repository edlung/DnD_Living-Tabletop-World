import type { Campaign } from '../data.ts';
import { store } from '../html.ts';
import { leafKey, whereOf, type Notes } from './find.ts';
import type { Leaf } from './leaves.ts';
import { write } from './journal.ts';

/**
 * The DM's notes in the margins (offline Stage 1370, ADR 0081): one note a spread, written on a slip
 * over the book, shown at the top of the left page in the DM's hand, found by the search. Kept on
 * the device with the book's state (the state file carries it); never on the TV.
 */
export const NOTE_MAX = 2000;

const keyOf = (campaign: Campaign): string => `notes:${campaign.id}`;

export const notesOf = (campaign: Campaign): Notes => store.get<Notes>(keyOf(campaign), {});

export function writeNote(campaign: Campaign, leaf: Leaf, text: string): Notes {
  const clean = text.replace(/\r\n/g, '\n').trim().slice(0, NOTE_MAX);
  const key = leafKey(leaf);
  const kept = Object.entries(notesOf(campaign)).filter(([k]) => k !== key);
  const next = Object.fromEntries(clean ? [...kept, [key, clean]] : kept);
  store.set(keyOf(campaign), next);
  if (clean) write(campaign, 'note', `${whereOf(campaign, leaf)}: ${clean}`.slice(0, 120));
  return next;
}
