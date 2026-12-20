import { store } from './html.ts';

/**
 * The names a table gives its heroes (offline Stage 1490, ADR 0091). A book's hero comes with a
 * name; the DM may give it the player's own on the hero's page. The name is kept on the DM's device
 * with the book's state and reaches a player's phone in the hero's QR code and over the relay; the
 * phone keeps it under the same key. An empty name is the book's own again.
 */
export const NAME_MAX = 40;

const keyOf = (campaign: string, hero: string) => `heroname:${campaign}:${hero}`;

export const cleanName = (text: string): string =>
  text.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

/** The name this device has for the hero, or null when it is the book's own. */
export function givenName(campaign: string, hero: string): string | null {
  const kept = store.get<string | null>(keyOf(campaign, hero), null);
  return typeof kept === 'string' && cleanName(kept) ? cleanName(kept) : null;
}

/** Keeps a name for the hero; an empty one, or the book's own, takes the given name off. */
export function giveName(campaign: string, hero: string, name: string, own = ''): void {
  const clean = cleanName(name);
  const next = clean && clean !== own ? clean : null;
  if (next !== givenName(campaign, hero)) store.set(keyOf(campaign, hero), next);
}

/** A name for a link: base64url of its UTF-8, which has no «.» and no «~». */
export function nameToLink(name: string): string {
  const bytes = new TextEncoder().encode(cleanName(name));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** The name a link carries, or null when it is not one. */
export function nameFromLink(text: string | undefined): string | null {
  if (!text || !/^[A-Za-z0-9_-]{1,120}$/.test(text)) return null;
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
      c.charCodeAt(0),
    );
    const name = cleanName(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return name || null;
  } catch {
    return null;
  }
}
