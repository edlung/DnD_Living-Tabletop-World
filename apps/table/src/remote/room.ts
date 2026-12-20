import { store } from '../html.ts';

/**
 * The table's room on the relay (ADR 0077). The DM's device makes one per book (128 random bits)
 * and keeps it, so codes printed earlier still reach the same book; a hero's QR code carries it
 * after the fragment as `~<room>`. A player's phone remembers the room it last joined for a book.
 */
export const ROOM = /^[A-Za-z0-9_-]{22}$/;
const MARK = '~';

function fresh(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** The DM's room for this book on this device, made the first time. */
export function tableRoom(campaign: string): string {
  const key = `room:${campaign}`;
  const kept = store.get<string>(key, '');
  if (ROOM.test(kept)) return kept;
  const room = fresh();
  store.set(key, room);
  return room;
}

/** A fragment with the room after it: `hero-<code>~<room>`. */
export function withRoom(fragment: string, room: string): string {
  return `${fragment}${MARK}${room}`;
}

/** Splits `#…~<room>` into the fragment the app routes by and the room, if a valid one. */
export function splitRoom(hash: string): { fragment: string; room: string | null } {
  const at = hash.lastIndexOf(MARK);
  if (at < 0) return { fragment: hash, room: null };
  const room = hash.slice(at + 1);
  return { fragment: hash.slice(0, at), room: ROOM.test(room) ? room : null };
}

/** The room a player's phone joined for a book (from the last code it opened). */
export function joinedRoom(campaign: string): string | null {
  const room = store.get<string>(`joined:${campaign}`, '');
  return ROOM.test(room) ? room : null;
}

export function joinRoom(campaign: string, room: string): void {
  store.set(`joined:${campaign}`, room);
}

/** Whether this phone sends its rolls to the TV (the card's «На ТВ»; on unless turned off). */
export function sendsToTv(campaign: string): boolean {
  return store.get<boolean>(`totv:${campaign}`, true);
}

export function setSendsToTv(campaign: string, on: boolean): void {
  store.set(`totv:${campaign}`, on);
}
