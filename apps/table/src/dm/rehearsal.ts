import { STATE_PREFIX, store } from '../html.ts';

/**
 * A rehearsal: the master walks the evening before anybody comes. Nothing of it is written into the
 * chronicle, and — since 2026-12-24, when a rehearsed step moved the real beginning — the book's place
 * and the steps marked on the way are put back when it ends. What to put back is kept with the
 * table, so a book closed in the middle of a rehearsal opens as it was before it.
 */
const PLACES = [
  ...['ribbon', 'ribbonkey', 'ribbonstep', 'story', 'storykey', 'storystep'],
  ...['page', 'pagekey', 'steps-played'],
];
/** What a rehearsed fight, a rest and a gift change. */
const TABLE = ['herohp', 'herobag', 'herodice', 'beforefight', 'given', 'ownfights'];
const PARTS = [...PLACES, ...TABLE, 'played', 'found', 'sheet-ticks'];
const keyOf = (id: string): string => `rehearsal:${id}`;

/** The fights this table keeps on the device. */
function fightsOf(id: string): readonly string[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(`${STATE_PREFIX}fight:${id}:`))
      .map((key) => key.slice(STATE_PREFIX.length));
  } catch {
    return [];
  }
}

const active = new Set<string>();
export const rehearsing = (id: string): boolean => active.has(id);

export function setRehearsal(id: string, on: boolean): void {
  if (on) {
    active.add(id);
    store.set(keyOf(id), {
      ...Object.fromEntries(PARTS.map((part) => [part, store.get<unknown>(`${part}:${id}`, null)])),
      fights: Object.fromEntries(fightsOf(id).map((key) => [key, store.get<unknown>(key, null)])),
    });
    return;
  }
  active.delete(id);
  const before = store.get<Record<string, unknown> | null>(keyOf(id), null);
  if (!before) return;
  for (const part of PARTS) {
    const was = before[part] ?? null;
    if (was === null) store.drop(`${part}:${id}`);
    else store.set(`${part}:${id}`, was);
  }
  // Fights by their own names: those begun in the rehearsal go, the others stand as they stood.
  const fights = (before['fights'] ?? {}) as Readonly<Record<string, unknown>>;
  for (const key of fightsOf(id)) if (!(key in fights)) store.drop(key);
  for (const [key, was] of Object.entries(fights)) store.set(key, was);
  store.drop(keyOf(id));
}

/** A rehearsal the last window did not end: the book is as it was before it. */
export function endForgotten(id: string): void {
  if (!active.has(id) && store.get<unknown>(keyOf(id), null)) setRehearsal(id, false);
}
