/**
 * Keeps the app for the next open without a network (offline Stage 1210): registers the service
 * worker the build writes (`sw.js`). On the development server there is none and nothing happens;
 * in LTW DM and LTW Player (`ltw://table`, offline Stage 1280) the app itself carries every file.
 *
 * A newer version of the table takes the place of the one a page was opened with while the page
 * is still open (the worker claims its pages and drops the older files). Since offline Stage 1540
 * the page knows it and says so where the DM reads — a notice in the book, a line on the shelf:
 * what the page has not loaded yet may not open until it is opened again, and opening it again
 * loses nothing, since the table's state is kept apart from the page. The TV and a player's card
 * say nothing: nobody presses a TV, and a card opens anew at its next visit.
 */
export const UPDATED_WORDS =
  'Стол обновился. Откройте его заново, когда будет удобно: страницы, бои и герои сохранятся.';

let updated = false;
const listeners = new Set<() => void>();

/** Whether a newer version took this page's place since it was opened. */
export const wasUpdated = (): boolean => updated;

/** Told once when it happens; a listener added after it is told at once. */
export function onUpdated(listener: () => void): () => void {
  if (updated) listener();
  else listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function keepOffline(): void {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  // A page opened under a worker hears of the next one; a first visit's own worker is no update.
  const hadWorker = navigator.serviceWorker.controller !== null;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker || updated) return;
    updated = true;
    for (const told of [...listeners]) told();
    listeners.clear();
  });
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
