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
  readonly group?: string;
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

// Positive list. Room IDs, joined URLs, the device's server code, pending
// communications and other groups never travel with a single group.
const parts = new Set(
  (
    'hero herolevel heroat heroname herohp heroclass herocopy heardclass fromdm gifts hurts hurt-receipts hurt-seen ' +
    'page pagekey ribbon ribbonkey ribbonstep story storykey storystep who level leveltold party herobag herodice journal beforefight notes played found steps-played outcomes postcards fight pace growth rumours given ownfights ownheroes lift ownsaid'
  ).split(' '),
);
/** The words of a story the master wrote (ADR 0124): every group of it plays the same ones. */
const STORY = `${STATE_PREFIX}ownbook:`;
const written = (text: string | null): number => {
  try {
    return Number((JSON.parse(text ?? '{}') as { changed?: unknown }).changed) || 0;
  } catch {
    return 0;
  }
};
const groupPattern = /^([a-z0-9][a-z0-9-]{0,63})(?:\.([1-9]\d?))?$/;
function metadata(text: string | null) {
  try {
    const value = JSON.parse(text ?? '{}') as { list?: unknown[] };
    return Array.isArray(value.list)
      ? value.list.flatMap((item) => {
          const row = item as { n: number; name: string; made: number } | null;
          return row &&
            Number.isInteger(row.n) &&
            row.n >= 0 &&
            row.n <= 99 &&
            typeof row.name === 'string'
            ? [
                {
                  n: row.n,
                  name: row.name.slice(0, 40),
                  made: Number.isFinite(row.made) ? row.made : 0,
                },
              ]
            : [];
        })
      : [];
  } catch {
    return [];
  }
}
/** Heroes painted for the players of these tables (ADR 0126): their sheets go along with whoever sits there. */
const PAINTED = `${STATE_PREFIX}studiohero:`;
const paintedIn = (entries: Readonly<Record<string, string | undefined>>, group: string) =>
  new Set(
    ['ownheroes', 'ownsaid'].flatMap((part) =>
      [
        ...(entries[`${STATE_PREFIX}${part}:${group}`] ?? '').matchAll(
          /studio\W[^}]*?([0-9a-f]{32})/g,
        ),
      ].map((found) => PAINTED + (found[1] ?? '')),
    ),
  );
function belongs(key: string, group: string): boolean {
  const [part, id] = key.slice(STATE_PREFIX.length).split(':');
  return id === group && !!part && parts.has(part);
}
export function saveGroupState(storage: Storage, group: string, now = new Date()): StateFile {
  const parsed = groupPattern.exec(group);
  if (!parsed) throw new StateFileError('Не удалось определить группу.');
  const n = Number(parsed[2] ?? 0),
    groups = STATE_PREFIX + 'groups:' + (parsed[1] ?? '');
  const entries: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k?.startsWith(STATE_PREFIX)) continue;
    // The story itself goes along with the group that plays it (ADR 0124).
    if (belongs(k, group) || k === STORY + (parsed[1] ?? '')) entries[k] = storage.getItem(k) ?? '';
  }
  for (const key of paintedIn(entries, group)) {
    const sheet = storage.getItem(key);
    if (sheet !== null) entries[key] = sheet;
  }
  const own = metadata(storage.getItem(groups)).find((g) => g.n === n) ?? { n, name: '', made: 0 };
  entries[groups] = JSON.stringify({ list: [own], active: n });
  return { kind: STATE_KIND, version: 1, group, saved: now.toISOString(), entries };
}

/** The entries of a state file this table would take: checked, with the keys and JSON values only. */
function accepted(text: string): {
  entries: [string, string][];
  saved: string | null;
  parsed: RegExpExecArray | null;
} {
  if (text.length > LIMIT) throw new StateFileError('Файл состояния слишком большой.');
  let file: Partial<StateFile> | null;
  try {
    file = JSON.parse(text) as Partial<StateFile> | null;
  } catch {
    throw new StateFileError('Это не файл состояния стола.');
  }
  if (
    !file ||
    file.kind !== STATE_KIND ||
    file.version !== 1 ||
    !file.entries ||
    typeof file.entries !== 'object' ||
    Array.isArray(file.entries)
  ) {
    throw new StateFileError('Это не файл состояния стола.');
  }
  const { group } = file;
  const parsed = typeof group === 'string' ? groupPattern.exec(group) : null;
  if (group !== undefined && !parsed) throw new StateFileError('Неизвестная группа.');
  const painted = parsed && group ? paintedIn(file.entries, group) : new Set<string>();
  const entries = Object.entries(file.entries).filter(([key, value]) => {
    if (!key.startsWith(STATE_PREFIX) || typeof value !== 'string') return false;
    if (parsed && group) {
      if (key === STATE_PREFIX + 'groups:' + (parsed[1] ?? '')) {
        return metadata(value).some((g) => g.n === Number(parsed[2] ?? 0));
      }
      const along = key === STORY + (parsed[1] ?? '') || painted.has(key);
      if (!belongs(key, group) && !along) return false;
    }
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
  });
  return { entries, parsed, saved: typeof file.saved === 'string' ? file.saved : null };
}

/** What a state file holds, before anything is written (offline Stage 1460): the DM is asked first. */
export function peekState(text: string): { count: number; saved: string | null } {
  const { entries, saved } = accepted(text);
  return { count: entries.length, saved };
}

/** Writes a saved state back; answers how many entries it wrote. */
export function loadState(storage: Storage, text: string): number {
  const { entries, parsed } = accepted(text);
  for (const [key, value] of entries) {
    if (parsed && key === STATE_PREFIX + 'groups:' + (parsed[1] ?? '')) {
      const n = Number(parsed[2] ?? 0);
      const own = metadata(value).find((g) => g.n === n);
      if (own) {
        const rest = metadata(storage.getItem(key)).filter((g) => g.n !== n);
        if (
          n !== 0 &&
          !rest.some((g) => g.n === 0) &&
          storage.getItem(STATE_PREFIX + 'journal:' + (parsed[1] ?? '')) !== null
        )
          rest.push({ n: 0, name: '', made: 0 });
        storage.setItem(key, JSON.stringify({ active: n, list: [...rest, own] }));
      }
      continue;
    }
    // One group's file never takes back what was written into its story since.
    if (parsed && key.startsWith(STORY) && written(storage.getItem(key)) > written(value)) continue;
    storage.setItem(key, value);
  }
  return entries.length;
}
