import { isCondition, type ConditionId } from '../fight/conditions.ts';
import type { Kept, Lasting } from '../player/hero-state.ts';
import { readRises } from '../rises.ts';
import { NAME_MAX as HERO_NAME_MAX } from '../hero-names.ts';
import { isCoin, MAX_AC, NAME_MAX, NOTE_MAX, type Coin, type Found } from '../player/purse.ts';

/**
 * A hero's kept state between a card and the table's book (offline Stage 1440, ADR 0088). A phone's
 * browser can clear what the card keeps (Safari after seven days without a visit), so the card sends
 * the state to the book, which keeps a copy on the DM's device (and in the table's state file) and
 * gives it back to a card that has nothing or an older state. `at` is when the player last changed
 * the hero, by the card's own clock and never going back; 0 with no state means «I have nothing».
 * Neither side trusts the relay or the other: every field is read anew, known keys only, small
 * whole numbers and short texts.
 */
export type HeroCopy = Omit<Kept, 'fromDm'>;

export interface RemoteKept {
  readonly v: 1;
  readonly campaign: string;
  readonly hero: string;
  /** The level the card stands at. */
  readonly level: number;
  readonly at: number;
  readonly state: HeroCopy | null;
}

const whole = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max;
const text = (x: unknown, max: number): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= max;
const record = (x: unknown): Record<string, unknown> | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;

/** The player's own notes: two or three pages of a phone. */
export const NOTES_MAX = 2000;
/** A few sentences about a hero the book does not know, and what stays from the stories before. */
export const ABOUT_MAX = 600;
export const LASTING_MAX = 12;
const MAX_FOUND = 60;
const MAX_USES = 40;

/** A state read anew: what is not a known field in range is left out; no hit points, no state. */
export function cleanCopy(value: unknown): HeroCopy | null {
  const v = record(value);
  if (!v || !whole(v['hp'], 999)) return null;
  const slots = (Array.isArray(v['slots']) ? (v['slots'] as unknown[]) : [])
    .slice(0, 10)
    .map((n) => (whole(n, 20) ? n : 0));
  const saves = record(v['saves']);
  const rises = readRises(v['rises']);
  const cast = record(v['cast']);
  const uses: Record<string, number> = {};
  for (const [id, n] of Object.entries(record(v['uses']) ?? {}).slice(0, MAX_USES))
    if (/^[a-z0-9-]{1,48}$/.test(id) && whole(n, 99)) uses[id] = n;
  const coins: Partial<Record<Coin, number>> = {};
  for (const [coin, n] of Object.entries(record(v['coins']) ?? {}))
    if (isCoin(coin) && whole(n, 999_999)) coins[coin] = n;
  const found: Found[] = [];
  for (const item of (Array.isArray(v['found']) ? (v['found'] as unknown[]) : []).slice(
    0,
    MAX_FOUND,
  )) {
    const f = record(item);
    if (!f || !text(f['id'], 32) || !/^[a-z0-9-]+$/.test(f['id']) || !text(f['name'], NAME_MAX))
      continue;
    found.push({
      id: f['id'],
      name: f['name'],
      ...(text(f['note'], NOTE_MAX) ? { note: f['note'] } : {}),
      ...(whole(f['ac'], MAX_AC) && f['ac'] > 0 ? { ac: f['ac'] } : {}),
    });
  }
  const lasting: Lasting[] = [];
  for (const item of (Array.isArray(v['lasting']) ? (v['lasting'] as unknown[]) : []).slice(
    0,
    LASTING_MAX,
  )) {
    const l = record(item);
    if (l && text(l['title'], 120) && text(l['text'], 700))
      lasting.push({
        title: l['title'],
        text: l['text'],
        ...(l['spent'] === true ? { spent: true } : {}),
      });
  }
  const conditions = (Array.isArray(v['conditions']) ? (v['conditions'] as unknown[]) : [])
    .filter((id): id is ConditionId => typeof id === 'string' && isCondition(id))
    .slice(0, 20);
  return {
    hp: v['hp'],
    slots,
    ...(whole(v['max'], 999) && v['max'] > 0 ? { max: v['max'] } : {}),
    ...(saves && whole(saves['ok'], 3) && whole(saves['fail'], 3)
      ? { saves: { ok: saves['ok'], fail: saves['fail'] } }
      : {}),
    ...(whole(v['temp'], 999) ? { temp: v['temp'] } : {}),
    ...(whole(v['hitDice'], 20) ? { hitDice: v['hitDice'] } : {}),
    ...(Object.keys(uses).length ? { uses } : {}),
    ...(typeof v['inspired'] === 'boolean' ? { inspired: v['inspired'] } : {}),
    ...(Object.keys(coins).length ? { coins } : {}),
    ...(found.length ? { found } : {}),
    ...(conditions.length ? { conditions } : {}),
    ...(whole(v['exhaustion'], 6) ? { exhaustion: v['exhaustion'] } : {}),
    ...(typeof v['concentrating'] === 'boolean' ? { concentrating: v['concentrating'] } : {}),
    ...(text(v['focus'], 80) ? { focus: v['focus'] } : {}),
    ...(cast && text(cast['id'], 48) && whole(cast['at'], Number.MAX_SAFE_INTEGER)
      ? { cast: { id: cast['id'], at: cast['at'] } }
      : {}),
    ...(text(v['notes'], NOTES_MAX) ? { notes: v['notes'] } : {}),
    ...(text(v['called'], HERO_NAME_MAX) ? { called: v['called'] } : {}),
    ...(text(v['about'], ABOUT_MAX) ? { about: v['about'] } : {}),
    ...(lasting.length ? { lasting } : {}),
    ...(rises.length ? { rises } : {}),
  };
}

const DAY = 86_400_000;

/**
 * A message read anew: this book's, one of its heroes, a level and a time in range. A time more
 * than a day ahead of this device's clock is not taken: it would outrank every later change.
 */
export function readRemoteKept(
  value: unknown,
  campaign: string,
  heroes: readonly string[],
  now: number = Date.now(),
): RemoteKept | null {
  const m = record(value);
  if (!m || m['v'] !== 1 || m['campaign'] !== campaign) return null;
  const { hero, level, at } = m;
  if (typeof hero !== 'string' || !heroes.includes(hero)) return null;
  if (!whole(level, 20) || level < 1 || !whole(at, now + DAY)) return null;
  const state = m['state'] === null || m['state'] === undefined ? null : cleanCopy(m['state']);
  if (m['state'] !== null && m['state'] !== undefined && !state) return null;
  // A state with no time, or a time with no state, says nothing.
  if ((state === null) !== (at === 0)) return null;
  return { v: 1, campaign, hero, level, at, state };
}

/** The relay's limit for a kept state leaves room for the envelope (`apps/relay`, 16 KiB). */
const ROOM_FOR_STATE = 12_000;
const bytes = (value: unknown): number => new TextEncoder().encode(JSON.stringify(value)).length;

/**
 * What a card sends of its state: never the DM's own conditions, and a long list of found things
 * loses its oldest entries in the copy (the phone keeps them all) until the message fits.
 */
export function copyFor(kept: Kept, limit = ROOM_FOR_STATE): HeroCopy {
  const rest = { ...kept } as { -readonly [K in keyof Kept]?: Kept[K] };
  delete rest.fromDm;
  let copy = rest as HeroCopy;
  let found = [...(copy.found ?? [])];
  while (found.length > 0 && bytes(copy) > limit) {
    found = found.slice(1);
    copy = { ...copy, found };
  }
  return copy;
}

/** What the book does with a card's word. */
export type Verdict = 'keep' | 'give' | 'nothing';

/**
 * The newer state wins (ADR 0088): the book keeps a card's newer state, gives its copy to a card
 * that has nothing or an older one, and does nothing when both are the same.
 */
export function judge(mine: { readonly at: number } | null, heard: RemoteKept): Verdict {
  if (heard.state === null) return mine ? 'give' : 'nothing';
  if (!mine || heard.at > mine.at) return 'keep';
  return heard.at < mine.at ? 'give' : 'nothing';
}
