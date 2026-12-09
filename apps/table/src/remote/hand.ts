import type { Ability } from '../data.ts';
import { isCoin, MAX_COINS, NAME_MAX, NOTE_MAX, type Coin } from '../player/purse.ts';
import { ABILITY, SKILLS } from '../words.ts';

/**
 * What the DM hands one player, and a roll the DM asks a phone for (offline Stage 1570, ADR 0096):
 * two kinds of the book's word to the cards (`gift`, `ask`). A gift is a found thing, coins, a
 * note for that player's eyes or a handout's text — one or several at once; an ask names a check,
 * never its difficulty. The card reads every field anew: short texts, known coins, known skills.
 */
export const NOTE_TEXT_MAX = 300;
export const HANDOUT_TITLE_MAX = 120;
export const HANDOUT_TEXT_MAX = 1500;

export interface Gift {
  /** Told apart from another gift, and from itself sent twice. */
  readonly id: string;
  readonly found?: { readonly name: string; readonly note?: string };
  readonly coins?: { readonly coin: Coin; readonly n: number };
  readonly note?: string;
  readonly handout?: { readonly title: string; readonly text: string };
}

export interface Ask {
  readonly id: string;
  readonly kind: 'skill' | 'ability' | 'save';
  readonly skill?: string;
  readonly ability?: Ability;
}

export function newId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const idOf = (x: unknown): string | null =>
  typeof x === 'string' && /^[a-z0-9]{6,16}$/.test(x) ? x : null;
const text = (x: unknown, max: number): string | null => {
  if (typeof x !== 'string') return null;
  const clean = x.replace(/[ \t]+/g, ' ').trim();
  return clean.length > 0 && clean.length <= max ? clean : null;
};
const record = (x: unknown): Record<string, unknown> | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;

export function readGift(body: Readonly<Record<string, unknown>>): Gift | null {
  const id = idOf(body['id']);
  if (!id) return null;
  const found = record(body['found']);
  const name = found ? text(found['name'], NAME_MAX) : null;
  const about = found ? text(found['note'], NOTE_MAX) : null;
  const coins = record(body['coins']);
  const coin =
    coins && typeof coins['coin'] === 'string' && isCoin(coins['coin']) ? coins['coin'] : null;
  const n = coins?.['n'];
  const amount =
    typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_COINS ? n : null;
  const note = text(body['note'], NOTE_TEXT_MAX);
  const handout = record(body['handout']);
  const title = handout ? text(handout['title'], HANDOUT_TITLE_MAX) : null;
  const words = handout ? text(handout['text'], HANDOUT_TEXT_MAX) : null;
  const gift: Gift = {
    id,
    ...(name ? { found: { name, ...(about ? { note: about } : {}) } } : {}),
    ...(coin && amount ? { coins: { coin, n: amount } } : {}),
    ...(note ? { note } : {}),
    ...(title && words ? { handout: { title, text: words } } : {}),
  };
  return gift.found || gift.coins || gift.note || gift.handout ? gift : null;
}

export function readAsk(body: Readonly<Record<string, unknown>>): Ask | null {
  const id = idOf(body['id']);
  const { kind, skill, ability } = body;
  if (!id) return null;
  if (kind === 'skill')
    return typeof skill === 'string' && skill in SKILLS ? { id, kind, skill } : null;
  if (kind !== 'ability' && kind !== 'save') return null;
  return typeof ability === 'string' && ability in ABILITY
    ? { id, kind, ability: ability as Ability }
    : null;
}

/** A rest the DM calls for the whole table (offline Stage 1580). */
export interface Rest {
  readonly id: string;
  readonly rest: 'short' | 'long';
}

export function readRest(body: Readonly<Record<string, unknown>>): Rest | null {
  const id = idOf(body['id']);
  const rest = body['rest'];
  return id && (rest === 'short' || rest === 'long') ? { id, rest } : null;
}

/** The label of the card's own button for the asked roll (`data-label`), and its words. */
export function askLabel(ask: Ask): string {
  if (ask.kind === 'skill') return SKILLS[ask.skill ?? '']?.name ?? '';
  const name = ask.ability ? ABILITY[ask.ability].name : '';
  return ask.kind === 'save' ? `Спасбросок: ${name}` : `Проверка: ${name}`;
}

/** What a gift is, in a few words, for the card's notice and the book's own line. */
export function giftWords(gift: Gift, coinShort: (coin: Coin) => string): string {
  const parts = [
    gift.found ? `находку «${gift.found.name}»` : '',
    gift.coins ? `${String(gift.coins.n)} ${coinShort(gift.coins.coin)}` : '',
    gift.handout ? `раздатку «${gift.handout.title}»` : '',
    gift.note ? 'записку' : '',
  ].filter(Boolean);
  return parts.join(', ');
}

/**
 * Damage the DM's fight dealt a hero whose hit points the phone keeps (playtest 2026-12-09,
 * finding 3): the amount and who dealt it. The card offers it; the player takes it or types
 * another number — the phone stays the hero's authority (ADR 0088).
 */
export interface Hurt {
  readonly id: string;
  readonly amount: number;
  readonly by?: string;
}

export const HURT_MAX = 999;
export const HURT_BY_MAX = 60;

export function readHurt(body: Readonly<Record<string, unknown>>): Hurt | null {
  const id = idOf(body['id']);
  const amount = body['amount'];
  if (!id || typeof amount !== 'number' || !Number.isInteger(amount)) return null;
  if (amount < 1 || amount > HURT_MAX) return null;
  const by = text(body['by'], HURT_BY_MAX);
  return { id, amount, ...(by ? { by } : {}) };
}
