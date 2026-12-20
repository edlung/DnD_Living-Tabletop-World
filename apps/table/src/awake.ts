/**
 * Keeps the screen awake while a page of the table is open and in front (offline Stage 1360,
 * ADR 0080): the DM's book, the TV and a player's card. The browser lets the lock go whenever the
 * page is hidden; it is taken again when the page comes back. Where the browser has no Screen Wake
 * Lock (or refuses it) nothing happens. Returns the function that lets it go.
 */
interface Sentinel {
  readonly release: () => Promise<void>;
  readonly addEventListener?: (type: 'release', listener: () => void) => void;
}

export function keepAwake(): () => void {
  const lockApi = (
    navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<Sentinel> } }
  ).wakeLock;
  if (!lockApi) return () => undefined;
  let lock: Sentinel | null = null;
  let asking = false;
  let stopped = false;
  const take = () => {
    if (stopped || asking || lock || document.visibilityState !== 'visible') return;
    asking = true;
    lockApi
      .request('screen')
      .then((sentinel) => {
        if (stopped) {
          void sentinel.release().catch(() => undefined);
          return;
        }
        lock = sentinel;
        sentinel.addEventListener?.('release', () => {
          lock = null;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        asking = false;
      });
  };
  document.addEventListener('visibilitychange', take);
  take();
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', take);
    void lock?.release().catch(() => undefined);
    lock = null;
  };
}
