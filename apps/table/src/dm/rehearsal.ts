import { store } from '../html.ts';

/**
 * A rehearsal: the master walks the evening before anybody comes. Nothing of it is written into the
 * chronicle, and — since 2026-12-24, when a rehearsed step moved the real beginning — the book's place
 * and the steps marked on the way are put back when it ends. What to put back is kept with the
 * table, so a book closed in the middle of a rehearsal opens as it was before it.
 */
const PLACES = ['ribbon', 'ribbonkey', 'story', 'storykey', 'page', 'pagekey', 'steps-played'];
const PARTS = [...PLACES, 'played', 'found', 'sheet-ticks'];
const keyOf = (id: string): string => `rehearsal:${id}`;

const active = new Set<string>();
export const rehearsing = (id: string): boolean => active.has(id);

export function setRehearsal(id: string, on: boolean): void {
  if (on) {
    active.add(id);
    store.set(
      keyOf(id),
      Object.fromEntries(PARTS.map((part) => [part, store.get<unknown>(`${part}:${id}`, null)])),
    );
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
  store.drop(keyOf(id));
}

/** A rehearsal the last window did not end: the book is as it was before it. */
export function endForgotten(id: string): void {
  if (!active.has(id) && store.get<unknown>(keyOf(id), null)) setRehearsal(id, false);
}
