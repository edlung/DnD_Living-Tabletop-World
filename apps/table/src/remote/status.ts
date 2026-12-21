import type { HeroStatus } from '../dm/fight-state.ts';

/**
 * A hero's status as a card sends it over the relay (ADR 0078 §4): the hero's key, hit points, the
 * maximum and death saving throws. The relay is not trusted: the book takes only a hero of its own
 * book and whole numbers in range, and stamps the time it heard it.
 */
export interface HurtReceipt {
  readonly id: string;
  readonly lost: number;
}

export function validIds(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 32 &&
    value.every((x: unknown) => typeof x === 'string' && /^[a-z0-9]{6,16}$/.test(x))
  );
}
function readReceipts(value: unknown): HurtReceipt[] | undefined {
  if (!Array.isArray(value) || value.length > 32) return undefined;
  const receipts: HurtReceipt[] = [];
  for (const entry of value as unknown[]) {
    if (!entry || typeof entry !== 'object') return undefined;
    const { id, lost } = entry as Record<string, unknown>;
    if (typeof id !== 'string' || !/^[a-z0-9]{6,16}$/.test(id) || !whole(lost, 999))
      return undefined;
    receipts.push({ id, lost });
  }
  return receipts;
}

export interface RemoteStatus {
  readonly pending?: readonly string[];
  readonly asks?: readonly string[];
  readonly skipped?: readonly string[];
  readonly autoFailed?: readonly string[];
  readonly receipts?: readonly HurtReceipt[];
  readonly sentAt?: number;
  readonly v: 1;
  readonly campaign: string;
  readonly hero: string;
  readonly hp: number;
  readonly temp?: number;
  readonly max: number;
  readonly saves: { readonly ok: number; readonly fail: number };
  /** The device that speaks: a random word of its own, kept on it (offline Stage 1590). */
  readonly device?: string;
}

/** The device a status came from, when it says one; the book tells two phones on one hero by it. */
export function readDevice(value: unknown): string | null {
  const device =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)['device']
      : null;
  return typeof device === 'string' && /^[a-z0-9]{6,16}$/.test(device) ? device : null;
}

/** This device's own word, made once and kept. */
export function deviceWord(
  get: (key: string) => string | null,
  set: (key: string, value: string) => void,
): string {
  const kept = get('device');
  if (kept && /^[a-z0-9]{6,16}$/.test(kept)) return kept;
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  const made = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  set('device', made);
  return made;
}

const whole = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max;

export function readRemoteStatus(
  value: unknown,
  campaign: string,
  heroes: readonly string[],
  now: number = Date.now(),
): HeroStatus | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  if (m['v'] !== 1 || m['campaign'] !== campaign) return null;
  const hero = m['hero'];
  if (typeof hero !== 'string' || !heroes.includes(hero)) return null;
  const saves = m['saves'] as Record<string, unknown> | null | undefined;
  const { hp, max } = m;
  if (!whole(max, 999) || max === 0 || !whole(hp, max)) return null;
  if (typeof saves !== 'object' || saves === null) return null;
  const { ok, fail } = saves;
  if (!whole(ok, 3) || !whole(fail, 3)) return null;
  const receipts = readReceipts(m['receipts']);
  const sentAt = m['sentAt'];
  const device = readDevice(m);
  return {
    hero,
    hp,
    ...(whole(m['temp'], 999) ? { temp: m['temp'] } : {}),
    max,
    saves: { ok, fail },
    at: now,
    ...(validIds(m['pending']) ? { pending: m['pending'] } : {}),
    ...(validIds(m['asks']) ? { asks: m['asks'] } : {}),
    ...(validIds(m['skipped']) ? { skipped: m['skipped'] } : {}),
    ...(validIds(m['autoFailed']) ? { autoFailed: m['autoFailed'] } : {}),
    ...(receipts ? { receipts } : {}),
    ...(device && whole(sentAt, Number.MAX_SAFE_INTEGER) ? { sentAt, device } : {}),
  };
}
