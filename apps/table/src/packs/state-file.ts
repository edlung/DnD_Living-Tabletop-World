import { STATE_PREFIX } from '../html.ts';

/**
 * What the table keeps on this device (plan §8.3): each book's open page and ribbon, the fights,
 * the heroes' hit points and spent slots, the sound switch — every `localStorage` key starting with
 * `STATE_PREFIX`. Saved as one JSON file and read back on another device or after clearing the
 * browser. Reading takes only keys with the prefix and values that are JSON, so a file cannot
 * write anything else of the site's storage.
 */
export const STATE_KIND = 'ltw-table-state';
const LIMIT = 5 * 1024 * 1024;

export interface StateFile {
  readonly kind: typeof STATE_KIND;
  readonly version: 1;
  readonly saved: string;
  readonly entries: Readonly<Record<string, string>>;
}

type Storage = Pick<globalThis.Storage, 'length' | 'key' | 'getItem' | 'setItem'>;

export function saveState(storage: Storage, now = new Date()): StateFile {
  const entries: Record<string, string> = {};
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key?.startsWith(STATE_PREFIX)) entries[key] = storage.getItem(key) ?? '';
  }
  return { kind: STATE_KIND, version: 1, saved: now.toISOString(), entries };
}

export class StateFileError extends Error {}

/** The entries of a state file this table would take: checked, with the keys and JSON values only. */
function accepted(text: string): { entries: [string, string][]; saved: string | null } {
  if (text.length > LIMIT) throw new StateFileError('Файл состояния слишком большой.');
  let file: Partial<StateFile>;
  try {
    file = JSON.parse(text) as Partial<StateFile>;
  } catch {
    throw new StateFileError('Это не файл состояния стола.');
  }
  if (file.kind !== STATE_KIND || file.version !== 1 || typeof file.entries !== 'object') {
    throw new StateFileError('Это не файл состояния стола.');
  }
  const entries = Object.entries(file.entries ?? {}).filter(([key, value]) => {
    if (!key.startsWith(STATE_PREFIX) || typeof value !== 'string') return false;
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
  });
  return { entries, saved: typeof file.saved === 'string' ? file.saved : null };
}

/** What a state file holds, before anything is written (offline Stage 1460): the DM is asked first. */
export function peekState(text: string): { count: number; saved: string | null } {
  const { entries, saved } = accepted(text);
  return { count: entries.length, saved };
}

/** Writes a saved state back; answers how many entries it wrote. */
export function loadState(storage: Storage, text: string): number {
  const { entries } = accepted(text);
  for (const [key, value] of entries) storage.setItem(key, value);
  return entries.length;
}
