import { recipients, type Seat } from './recipients.ts';

/**
 * The relay's rooms (ADR 0077): who listens in a room and how often a room or an address may post.
 * Nothing here is stored beyond the listeners that are connected and a minute of counts; a roll is
 * passed to the listeners and forgotten. Pure: the clock is given, so the limits are testable.
 */
export interface Listener {
  readonly seat?: Seat | null;
  send(event: string, data: string): void;
}

export interface Limits {
  /** Listeners in one room: the DM's book, perhaps open in a second tab. */
  readonly listenersPerRoom: number;
  /** Cards listening on a room's cards' side (ADR 0084): a big party's phones, opened twice. */
  readonly cardsPerRoom?: number;
  readonly listeners: number;
  readonly rooms: number;
  /** Posts in a minute from one address and into one room. */
  readonly postsPerAddress: number;
  readonly postsPerRoom: number;
}

export const LIMITS: Limits = {
  listenersPerRoom: 4,
  cardsPerRoom: 16,
  listeners: 1000,
  rooms: 1000,
  // A whole table posts from one home address: rolls and the heroes' statuses (ADR 0078).
  postsPerAddress: 150,
  postsPerRoom: 240,
};

/** A room is 128 random bits in base64url, made by the DM's device. */
export const ROOM = /^[A-Za-z0-9_-]{22}$/;

const MINUTE = 60_000;

export type Join = { readonly ok: true; readonly leave: () => void } | { readonly ok: false };
export type Post =
  | { readonly ok: true; readonly heard: number; readonly ambiguous?: true }
  | { readonly ok: false; readonly reason: 'busy' };

export class Hub {
  readonly #limits: Limits;
  readonly #now: () => number;
  readonly #rooms = new Map<string, Set<Listener>>();
  readonly #counts = new Map<string, { start: number; n: number }>();
  #listeners = 0;

  constructor(limits: Limits = LIMITS, now: () => number = Date.now) {
    this.#limits = limits;
    this.#now = now;
  }

  get listeners(): number {
    return this.#listeners;
  }

  join(room: string, listener: Listener): Join {
    const set = this.#rooms.get(room);
    if (this.#listeners >= this.#limits.listeners) return { ok: false };
    const most = room.endsWith('~cards')
      ? (this.#limits.cardsPerRoom ?? this.#limits.listenersPerRoom)
      : this.#limits.listenersPerRoom;
    if (set && set.size >= most) return { ok: false };
    if (!set && this.#rooms.size >= this.#limits.rooms) return { ok: false };
    const members = set ?? new Set<Listener>();
    this.#rooms.set(room, members);
    members.add(listener);
    this.#listeners += 1;
    let left = false;
    return {
      ok: true,
      leave: () => {
        if (left) return;
        left = true;
        members.delete(listener);
        this.#listeners -= 1;
        if (members.size === 0) this.#rooms.delete(room);
      },
    };
  }

  /**
   * Passes `data` to the room's listeners as `event` (a roll, a hero's status: ADR 0078, or a call
   * for a pause: ADR 0080);
   * counts against the address and the room first.
   */
  post(room: string, address: string, data: string, event: RelayEvent = 'roll'): Post {
    if (
      !this.#count(`a:${address}`, this.#limits.postsPerAddress) ||
      !this.#count(`r:${room}`, this.#limits.postsPerRoom)
    )
      return { ok: false, reason: 'busy' };
    const members = this.#rooms.get(room);
    if (!members) return { ok: true, heard: 0 };
    const delivery = recipients([...members], event, data);
    if (delivery.ambiguous) return { ok: true, heard: 0, ambiguous: true };
    for (const listener of delivery.listeners) listener.send(event, data);
    return { ok: true, heard: delivery.listeners.length };
  }

  #count(key: string, limit: number): boolean {
    const now = this.#now();
    if (this.#counts.size > 10_000) {
      for (const [k, v] of this.#counts) if (now - v.start >= MINUTE) this.#counts.delete(k);
    }
    const entry = this.#counts.get(key);
    if (!entry || now - entry.start >= MINUTE) {
      this.#counts.set(key, { start: now, n: 1 });
      return true;
    }
    if (entry.n >= limit) return false;
    entry.n += 1;
    return true;
  }
}

/**
 * What a post must look like before it is passed on: a small object with the roll's parts. The DM's
 * book checks every field again (it does not trust the relay); here only the shape and the sizes,
 * and the object is written anew so nothing else rides along.
 */
export function readPost(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const short = (x: unknown, max: number) => typeof x === 'string' && x.length <= max;
  if (v['v'] !== 1 || !short(v['campaign'], 80) || !short(v['who'], 120) || !short(v['title'], 120))
    return null;
  const result = v['result'];
  if (typeof result !== 'object' || result === null || Array.isArray(result)) return null;
  return JSON.stringify({
    v: 1,
    campaign: v['campaign'],
    who: v['who'],
    ...(short(v['hero'], 80) ? { hero: v['hero'] } : {}),
    ...(typeof v['askId'] === 'string' && /^[a-z0-9]{6,16}$/.test(v['askId'])
      ? { askId: v['askId'] }
      : {}),
    ...(v['combat'] === true ? { combat: true } : {}),
    title: v['title'],
    result,
  });
}

/**
 * A hero's status from a card (ADR 0078): which hero, its hit points and death saving throws. Only
 * small whole numbers pass; the object is written anew. The book checks the hero against its book.
 */
export function readStatus(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const short = (x: unknown, max: number) =>
    typeof x === 'string' && x.length > 0 && x.length <= max;
  const small = (x: unknown, max: number) =>
    typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max;
  const saves = v['saves'];
  if (typeof saves !== 'object' || saves === null) return null;
  const s = saves as Record<string, unknown>;
  if (
    v['v'] !== 1 ||
    !short(v['campaign'], 80) ||
    !short(v['hero'], 80) ||
    !small(v['hp'], 999) ||
    !small(v['max'], 999) ||
    !small(s['ok'], 3) ||
    !small(s['fail'], 3)
  )
    return null;
  // Which device speaks (offline Stage 1590): a short random word the card made for itself, so
  // that the book can tell two phones that opened one hero. Passed when well-formed, else left out.
  const device = v['device'];
  const ids = (a: unknown) =>
    Array.isArray(a) &&
    a.length <= 32 &&
    a.every((x: unknown) => typeof x === 'string' && /^[a-z0-9]{6,16}$/.test(x));
  const receipts = v['receipts'];
  const validReceipts =
    Array.isArray(receipts) &&
    receipts.length <= 32 &&
    receipts.every((r: unknown) => {
      if (!r || typeof r !== 'object') return false;
      const { id, lost } = r as Record<string, unknown>;
      return typeof id === 'string' && /^[a-z0-9]{6,16}$/.test(id) && small(lost, 999);
    });
  return JSON.stringify({
    v: 1,
    campaign: v['campaign'],
    hero: v['hero'],
    hp: v['hp'],
    ...(small(v['temp'], 999) ? { temp: v['temp'] } : {}),
    max: v['max'],
    saves: { ok: s['ok'], fail: s['fail'] },
    ...(ids(v['pending']) ? { pending: v['pending'] } : {}),
    ...(ids(v['asks']) ? { asks: v['asks'] } : {}),
    ...(ids(v['skipped']) ? { skipped: v['skipped'] } : {}),
    ...(ids(v['autoFailed']) ? { autoFailed: v['autoFailed'] } : {}),
    ...(validReceipts
      ? { receipts: receipts.map(({ id, lost }: { id: string; lost: number }) => ({ id, lost })) }
      : {}),
    ...(small(v['sentAt'], Number.MAX_SAFE_INTEGER) ? { sentAt: v['sentAt'] } : {}),
    ...(typeof device === 'string' && /^[a-z0-9]{6,16}$/.test(device) ? { device } : {}),
  });
}

/**
 * What the relay passes on: a roll, a hero's status (ADR 0078), a call for a pause (ADR 0080), the
 * heroes' conditions from the DM's fight to the cards (ADR 0084), a card's kept state to the book
 * and the book's copy back to the cards (ADR 0088).
 */
export type RelayEvent =
  | 'roll'
  | 'status'
  | 'pause'
  | 'conditions'
  | 'kept'
  | 'restore'
  | 'table'
  | 'screen'
  | 'tell'
  | 'move';

/**
 * A hero's kept state (offline Stage 1440, ADR 0088): from a card to the book (`kept`; `state` is
 * null when the card has nothing and asks for the book's copy) and from the book back to the cards
 * (`restore`, always with a state). The state is the card's own small object and is passed as it
 * is, under the body's limit; the book and the card each check every field of it themselves.
 */
export function readKept(text: string, mustCarry = false): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const short = (x: unknown, max: number) =>
    typeof x === 'string' && x.length > 0 && x.length <= max;
  const whole = (x: unknown, min: number, max: number) =>
    typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
  const state = v['state'] ?? null;
  if (
    (v['v'] !== 1 && !(mustCarry && v['v'] === 2)) ||
    !short(v['campaign'], 80) ||
    !short(v['hero'], 80) ||
    !whole(v['level'], 1, 20) ||
    !whole(v['at'], 0, Number.MAX_SAFE_INTEGER) ||
    typeof state !== 'object' ||
    Array.isArray(state) ||
    (mustCarry && state === null)
  )
    return null;
  return JSON.stringify({
    v: 1,
    campaign: v['campaign'],
    hero: v['hero'],
    level: v['level'],
    at: v['at'],
    state,
  });
}

/**
 * A call for a pause from a card (offline Stage 1360, ADR 0080): only the book it is for, never who
 * asked. The object is written anew so nothing else rides along.
 */
export function readPause(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const campaign = v['campaign'];
  if (v['v'] !== 1 || typeof campaign !== 'string' || campaign.length === 0 || campaign.length > 80)
    return null;
  return JSON.stringify({ v: 1, campaign });
}

/**
 * A player leads the own figure in the hero's turn (docs/GRIMOIRE_PLAN.md, step 2): the book, the
 * hero, the fight and the square. The book itself says whether the hero may go there; the object is
 * written anew so nothing else rides along.
 */
export function readMove(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const { v, campaign, hero, fight, x, y } = value as Record<string, unknown>;
  const name = (s: unknown): s is string => typeof s === 'string' && s.length > 0 && s.length <= 80;
  const square = (n: unknown): n is number =>
    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 60;
  if (v !== 1 || !name(campaign) || !name(hero) || !name(fight) || !square(x) || !square(y))
    return null;
  return JSON.stringify({ v: 1, campaign, hero, fight, x, y });
}

/** The cards' side of a room (ADR 0084): phones listen there, so a book's listeners count alone. */
export const cardsOf = (room: string): string => `${room}~cards`;

/** The screens' side of a room (ADR 0092): a TV on another device listens there. */
export const tvOf = (room: string): string => `${room}~tv`;

const MAX_HEROES = 12;
const MAX_CONDITIONS = 20;

/**
 * The heroes' conditions from the DM's fight (offline Stage 1400, ADR 0084): for each hero of the
 * book, the conditions with their rounds left (or none: until the DM takes them off) and whether it
 * concentrates. Only short names and small whole numbers pass; the object is written anew.
 */
export function readConditions(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const short = (x: unknown, max: number): x is string =>
    typeof x === 'string' && x.length > 0 && x.length <= max;
  const heroes = v['heroes'];
  if (v['v'] !== 1 || !short(v['campaign'], 80) || !Array.isArray(heroes)) return null;
  if (heroes.length > MAX_HEROES) return null;
  const clean: {
    hero: string;
    conditions: { id: string; rounds: number | null }[];
    concentrating: boolean;
  }[] = [];
  for (const item of heroes as unknown[]) {
    if (typeof item !== 'object' || item === null) return null;
    const h = item as Record<string, unknown>;
    const list = h['conditions'];
    if (!short(h['hero'], 80) || !Array.isArray(list) || list.length > MAX_CONDITIONS) return null;
    const conditions: { id: string; rounds: number | null }[] = [];
    for (const c of list as unknown[]) {
      if (typeof c !== 'object' || c === null) return null;
      const one = c as Record<string, unknown>;
      const id = one['id'];
      const rounds = one['rounds'];
      if (typeof id !== 'string' || !/^[a-z]{3,20}$/.test(id)) return null;
      if (
        rounds !== null &&
        !(typeof rounds === 'number' && Number.isInteger(rounds) && rounds >= 0 && rounds <= 1000)
      )
        return null;
      conditions.push({ id, rounds });
    }
    clean.push({ hero: h['hero'], conditions, concentrating: h['concentrating'] === true });
  }
  return JSON.stringify({ v: 1, campaign: v['campaign'], heroes: clean });
}

/**
 * The table's word to the cards (offline Stage 1490, ADR 0091): the level the DM's table has
 * reached and the names the DM gave the heroes. Only a level in range, hero keys and short names
 * pass; the object is written anew.
 */
export function readTable(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const short = (x: unknown, max: number): x is string =>
    typeof x === 'string' && x.length > 0 && x.length <= max;
  const { level, heroes } = v;
  if (v['v'] !== 1 || !short(v['campaign'], 80) || !Array.isArray(heroes)) return null;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 20) return null;
  if (heroes.length > MAX_HEROES) return null;
  const names: { hero: string; name: string }[] = [];
  for (const item of heroes as unknown[]) {
    if (typeof item !== 'object' || item === null) return null;
    const h = item as Record<string, unknown>;
    if (!short(h['hero'], 80) || !short(h['name'], 60)) return null;
    names.push({ hero: h['hero'], name: h['name'] });
  }
  return JSON.stringify({ v: 1, campaign: v['campaign'], level, heroes: names });
}

/**
 * What the DM's book shows, for a TV on another device (offline Stage 1500, ADR 0092): the screen's
 * state or a roll thrown for the table. The relay checks the envelope and passes the body as it
 * is, under the larger body's limit; the screen reads every field of it anew.
 */
export function readScreen(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const { campaign, type, body } = v;
  if (v['v'] !== 1 || typeof campaign !== 'string' || campaign.length === 0) return null;
  if (campaign.length > 80 || (type !== 'state' && type !== 'roll')) return null;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  return JSON.stringify({ v: 1, campaign, type, body });
}

/**
 * The book's word to the cards (offline Stage 1550, ADR 0095): whose turn it is in the fight, and
 * later what the DM hands a player or asks of one. One route for these small messages: the relay
 * checks the envelope — the book, a kind's short name, the hero it is for or nobody for all — and
 * passes the body as it is under the ordinary body's limit; a card takes only the kinds it knows
 * and reads every field of a body anew.
 */
export function readTell(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const { campaign, kind, body } = v;
  const to = v['to'] ?? null;
  // A sender can insist on addressed delivery. Pre-routing relays reject v2 instead of broadcasting.
  if (
    (v['v'] !== 1 && !(v['v'] === 2 && to !== null)) ||
    typeof campaign !== 'string' ||
    campaign.length === 0
  )
    return null;
  if (kind === 'gift' && v['to'] === undefined) return null;
  if (campaign.length > 80 || typeof kind !== 'string' || !/^[a-z][a-z-]{1,19}$/.test(kind))
    return null;
  if (to !== null && (typeof to !== 'string' || to.length === 0 || to.length > 80)) return null;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  return JSON.stringify({ v: 1, campaign, kind, to, body });
}
