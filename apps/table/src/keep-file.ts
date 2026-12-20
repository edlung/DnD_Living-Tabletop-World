import { markSaved } from './keep.ts';
import { saveState } from './packs/state-file.ts';

/**
 * The table's state saved to a file from wherever the DM is — the shelf, and since offline Stage
 * 1540 the book itself: a download named by the day, and the reminder to save falls silent.
 */
export function saveStateToFile(now = new Date()): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(saveState(localStorage, now))], { type: 'application/json' }),
  );
  link.download = `стол-${now.toISOString().slice(0, 10)}.json`;
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 1000);
  markSaved(now.getTime());
}
