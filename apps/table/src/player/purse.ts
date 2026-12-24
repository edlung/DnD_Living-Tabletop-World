import type { Kept } from './hero-state.ts';

/**
 * The hero's purse and the things found on the way (offline Stage 1360, ADR 0080): coins of the
 * SRD's five kinds, given and spent by a number, and a list the player writes — a name and a note.
 * Both stay on the player's phone with the rest of the card.
 */
export type Coin = 'pp' | 'gp' | 'ep' | 'sp' | 'cp';

export const COINS: readonly {
  readonly id: Coin;
  readonly name: string;
  readonly short: string;
  readonly gp: number;
}[] = [
  { id: 'pp', name: 'Платиновые', short: 'пм', gp: 10 },
  { id: 'gp', name: 'Золотые', short: 'зм', gp: 1 },
  { id: 'ep', name: 'Электрумовые', short: 'эм', gp: 0.5 },
  { id: 'sp', name: 'Серебряные', short: 'см', gp: 0.1 },
  { id: 'cp', name: 'Медные', short: 'мм', gp: 0.01 },
];

export const isCoin = (id: string): id is Coin => COINS.some((c) => c.id === id);

export interface Found {
  readonly id: string;
  readonly name: string;
  readonly note?: string;
  /** What it adds to the armour class while the hero has it on (a ring of protection, a shield). */
  readonly ac?: number;
}
export const MAX_AC = 5;

/** What the things the hero wears add to the armour class. */
export const acBonus = (kept: Pick<Kept, 'found'>): number =>
  (kept.found ?? []).reduce((sum, item) => sum + (item.ac ?? 0), 0);

export const MAX_COINS = 999_999;
export const NAME_MAX = 80;
export const NOTE_MAX = 300;

const whole = (n: number): number => Math.max(0, Math.round(Number.isFinite(n) ? n : 0));

export const coinsOf = (kept: Kept, coin: Coin): number => kept.coins?.[coin] ?? 0;

export function gainCoins(kept: Kept, coin: Coin, amount: number): Kept {
  const n = whole(amount);
  if (n === 0) return kept;
  return {
    ...kept,
    coins: { ...(kept.coins ?? {}), [coin]: Math.min(MAX_COINS, coinsOf(kept, coin) + n) },
  };
}

/** Why the coins cannot be spent: more than the purse holds. */
export function spendRefusal(kept: Kept, coin: Coin, amount: number): string | null {
  const have = coinsOf(kept, coin);
  return whole(amount) > have ? `В кошельке только ${String(have)}` : null;
}

export function spendCoins(kept: Kept, coin: Coin, amount: number): Kept {
  const n = whole(amount);
  if (n === 0 || spendRefusal(kept, coin, n)) return kept;
  return { ...kept, coins: { ...(kept.coins ?? {}), [coin]: coinsOf(kept, coin) - n } };
}

/** The purse in gold, for the line under it: «≈ 12,5 зм». */
export function worthGp(kept: Kept): number {
  const sum = COINS.reduce((total, c) => total + coinsOf(kept, c.id) * c.gp, 0);
  return Math.round(sum * 100) / 100;
}

const clean = (text: string, max: number): string => text.replace(/\s+/g, ' ').trim().slice(0, max);

function freshId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** A found thing written down, or changed when `id` names one already there; no name, no change. */
export function writeFound(kept: Kept, name: string, note: string, id?: string, ac = 0): Kept {
  const n = clean(name, NAME_MAX);
  if (!n) return kept;
  const text = clean(note, NOTE_MAX);
  const item: Found = {
    id: id ?? freshId(),
    name: n,
    ...(text ? { note: text } : {}),
    ...(ac > 0 ? { ac: Math.min(MAX_AC, whole(ac)) } : {}),
  };
  const list = kept.found ?? [];
  return {
    ...kept,
    found: list.some((f) => f.id === item.id)
      ? list.map((f) => (f.id === item.id ? item : f))
      : [...list, item],
  };
}

export const dropFound = (kept: Kept, id: string): Kept => ({
  ...kept,
  found: (kept.found ?? []).filter((f) => f.id !== id),
});
