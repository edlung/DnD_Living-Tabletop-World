import { store } from './html.ts';
import { nativeApp } from './native.ts';

/**
 * Keeping the table's state (offline Stage 1320). In LTW DM and LTW Player the state is the app's
 * own. In a browser it can be cleared: Safari clears a site's data after seven days without a visit
 * unless it is on the Home Screen, and any browser may clear it when the device runs short of space.
 * So the client asks the browser to keep it (`navigator.storage.persist`), says plainly where it
 * stands, and reminds the DM to save the state to a file when the table changed since the last save.
 */
export type Keeping = 'app' | 'kept' | 'home-screen' | 'may-clear';

let asked: Promise<boolean> | null = null;

/** Asks once a load; answers whether the browser keeps this site's data. */
export function askToKeep(): Promise<boolean> {
  asked ??= (async () => {
    try {
      const storage = navigator.storage as StorageManager | undefined;
      if (!storage?.persist) return false;
      return (await storage.persisted()) || (await storage.persist());
    } catch {
      return false;
    }
  })();
  return asked;
}

const standalone = (): boolean =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

const appleBrowser = (): boolean =>
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function keeping(): Promise<Keeping> {
  if (nativeApp() || !/^https?:$/.test(location.protocol)) return 'app';
  if (await askToKeep()) return 'kept';
  if (appleBrowser() && !standalone()) return 'home-screen';
  return 'may-clear';
}

/** The words for where the state stands, for the shelf. */
export const KEEPING_WORDS: Readonly<Record<Keeping, string>> = {
  app: 'Книги и состояние стола хранятся в приложении на этом устройстве.',
  kept: 'Браузер обещал не стирать книги и состояние стола на этом устройстве.',
  'home-screen':
    'Safari стирает данные сайта через 7 дней без входа. Добавьте стол на экран «Домой» (Поделиться → На экран «Домой») и сохраняйте состояние в файл после вечера.',
  'may-clear':
    'Браузер может стереть данные, когда на устройстве мало места. Сохраняйте состояние в файл после вечера.',
};

/** The table changed since its state was last saved to a file (a fight, a page, hit points). */
export function unsaved(): boolean {
  const changed = store.get<number>('meta:changed', 0);
  return changed > store.get<number>('meta:saved', 0);
}

export function markSaved(now = Date.now()): void {
  store.set('meta:saved', now);
}
