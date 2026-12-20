import type { TvState } from '../link.ts';

// The old client kept one frame. Its campaign field identifies the only group that may inherit it.
const legacy = 'ltw-offline:tv';
const keyOf = (group: string) => `${legacy}:${group}`;
const memory = new Map<string, TvState>();
const unsaved = new Set<string>();
const stores = [() => localStorage, () => sessionStorage];

export function remember(frame: TvState): void {
  memory.set(frame.campaign, frame);
  for (const getStorage of stores) {
    try {
      getStorage().setItem(keyOf(frame.campaign), JSON.stringify(frame));
      unsaved.delete(frame.campaign);
      return;
    } catch {
      /* Fall back to tab storage, then memory. */
    }
  }
  unsaved.add(frame.campaign);
}

export function current(group: string): TvState | null {
  if (unsaved.has(group)) return memory.get(group) ?? null;
  let readable = false;
  for (const key of [keyOf(group), legacy]) {
    for (const getStorage of stores) {
      try {
        const saved = getStorage().getItem(key);
        readable = true;
        if (!saved) continue;
        const frame = JSON.parse(saved) as TvState | null;
        if (frame?.campaign === group) return frame;
      } catch {
        /* Try the other copy. */
      }
    }
  }
  return readable ? null : (memory.get(group) ?? null);
}

export function forgetFrame(group: string): void {
  memory.delete(group);
  unsaved.delete(group);
  for (const getStorage of stores) {
    try {
      const storage = getStorage();
      storage.removeItem(keyOf(group));
      const saved = storage.getItem(legacy);
      if (saved && (JSON.parse(saved) as TvState | null)?.campaign === group)
        storage.removeItem(legacy);
    } catch {
      /* This browser may have no persistent storage. */
    }
  }
}
