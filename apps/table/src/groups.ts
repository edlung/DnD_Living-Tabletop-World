import { STATE_PREFIX, store } from './html.ts';
import { forgetFrame } from './tv/frames.ts';

/**
 * A book's groups of players (offline Stage 1600, ADR 0098). One book is led for several groups on
 * one device, or again from its first page, and each group keeps its own table: the open page, the
 * journal, the fights, the heroes' names and hit points, the level, the room on the relay.
 *
 * A group is the book under another name. The first group is the book's own id (`lighthouse`), as
 * every device kept it before groups; a later one is `<book>.<n>` (`lighthouse.2`). The name is
 * the campaign's id everywhere the client keeps or sends something, so nothing else had to learn
 * of groups: the keys, the TV's state and the relay's envelopes differ by themselves, and a code
 * shown to a phone carries the group in its address. A book's id never holds a dot, so the two
 * cannot be confused. Only what reads the book's pack asks for `bookOf`.
 */
export interface Group {
  /** 0 for the first group, then 1, 2… as they were made. */
  readonly n: number;
  /** The DM's name for it; empty until given. */
  readonly name: string;
  /** When it was made, in milliseconds since 1970 (0 for a first group never touched). */
  readonly made: number;
}

const NAME = /^([a-z0-9][a-z0-9-]{0,63})\.([1-9]\d?)$/;
export const MAX_GROUPS = 12;
export const NAME_MAX = 40;

/** The book a campaign id belongs to: `lighthouse.2` → `lighthouse`. */
export const bookOf = (id: string): string => NAME.exec(id)?.[1] ?? id;

/** The group a campaign id names: 0 for the book's own id. */
export const groupOf = (id: string): number => Number(NAME.exec(id)?.[2] ?? 0);

export const inGroup = (book: string, n: number): string => (n > 0 ? `${book}.${String(n)}` : book);

interface Kept {
  readonly list: readonly Group[];
  readonly active: number;
}

const FIRST: Group = { n: 0, name: '', made: 0 };
const keyOf = (book: string): string => `groups:${book}`;

function clean(value: unknown): Kept {
  const kept = (value ?? {}) as Partial<Kept>;
  const seen = new Set<number>();
  const list = (Array.isArray(kept.list) ? kept.list : [])
    .filter(
      (g): g is Group =>
        typeof g === 'object' &&
        g !== null &&
        Number.isInteger((g as Group).n) &&
        (g as Group).n >= 0 &&
        (g as Group).n <= 99 &&
        typeof (g as Group).name === 'string',
    )
    .filter((g) => !seen.has(g.n) && seen.add(g.n))
    .map((g) => ({
      n: g.n,
      name: g.name.slice(0, NAME_MAX),
      made: Number.isFinite(g.made) ? g.made : 0,
    }))
    .sort((a, b) => a.n - b.n);
  const groups = list.length ? list : [FIRST];
  const active = groups.some((g) => g.n === kept.active)
    ? Number(kept.active)
    : (groups[0] ?? FIRST).n;
  return { list: groups, active };
}

const read = (book: string): Kept => clean(store.get<unknown>(keyOf(book), null));

/** A book's groups, the oldest first; a book nobody split has its one first group. */
export const groupsOf = (book: string): Group[] => [...read(book).list];

/** The name a group is called by: the DM's, or its number among the book's groups. */
export const groupName = (group: Group): string =>
  group.name || (group.n === 0 ? 'Первая группа' : `Группа ${String(group.n + 1)}`);

/** The campaign id the shelf opens: the group the DM's book was last opened for. */
export const activeId = (book: string): string => inGroup(book, read(book).active);

/** The group of an open DM's book, or null while the book has one group only. */
export function groupOpen(id: string): Group | null {
  const { list } = read(bookOf(id));
  return list.length > 1 ? (list.find((g) => g.n === groupOf(id)) ?? null) : null;
}

/** The DM's book opened for a group: it is the one the shelf opens next, and is listed. */
export function enterGroup(id: string, now: number = Date.now()): void {
  const book = bookOf(id);
  const n = groupOf(id);
  const kept = read(book);
  const known = kept.list.some((g) => g.n === n);
  if (known && kept.active === n) return;
  const list = known ? kept.list : [...kept.list, { n, name: '', made: now }];
  store.set(keyOf(book), clean({ list, active: n }));
}

const tidy = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

/** A new group of the book, begun from its first page; null when the book has `MAX_GROUPS`. */
export function addGroup(book: string, name: string, now: number = Date.now()): string | null {
  const kept = read(book);
  if (kept.list.length >= MAX_GROUPS) return null;
  const n = Math.max(...kept.list.map((g) => g.n)) + 1;
  if (n > 99) return null;
  store.set(
    keyOf(book),
    clean({ list: [...kept.list, { n, name: tidy(name), made: now }], active: n }),
  );
  return inGroup(book, n);
}

export function renameGroup(id: string, name: string): void {
  const book = bookOf(id);
  const kept = read(book);
  const n = groupOf(id);
  store.set(
    keyOf(book),
    clean({ ...kept, list: kept.list.map((g) => (g.n === n ? { ...g, name: tidy(name) } : g)) }),
  );
}

/**
 * The keys of one group among a storage's: those with the campaign id as a whole part between
 * colons (`journal:lighthouse.2`, `hero:lighthouse.2:finn`). The list of the book's groups itself
 * is not a group's.
 */
export function keysOfGroup(keys: readonly string[], id: string): string[] {
  return keys.filter((key) => {
    if (!key.startsWith(STATE_PREFIX)) return false;
    const parts = key.slice(STATE_PREFIX.length).split(':');
    return parts[0] !== 'groups' && parts.includes(id);
  });
}

type Storage = Pick<globalThis.Storage, 'length' | 'key' | 'removeItem'>;

/**
 * Takes a group's table off this device; the book's last group stays. Answers how many entries
 * went, or null when nothing was removed.
 */
export function removeGroup(id: string, storage: Storage = localStorage): number | null {
  const book = bookOf(id);
  const kept = read(book);
  const n = groupOf(id);
  if (kept.list.length < 2 || !kept.list.some((g) => g.n === n)) return null;
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key) keys.push(key);
  }
  const mine = keysOfGroup(keys, id);
  for (const key of mine) storage.removeItem(key);
  forgetFrame(id);
  const list = kept.list.filter((g) => g.n !== n);
  store.set(
    keyOf(book),
    clean({ list, active: kept.active === n ? (list[0] ?? FIRST).n : kept.active }),
  );
  return mine.length;
}
