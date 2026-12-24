import type { Campaign, Hero } from './data.ts';
import { copyOf } from './dm/hero-health.ts';
import { faceName, meetFaces } from './faces.ts';
import { bookOf } from './groups.ts';
import { store } from './html.ts';
import { ownAsHero, ownHeroes, readOwn, worldOf, type OwnHero, type World } from './own-heroes.ts';
import { NO_BOOK, withStrangers } from './growth/strangers.ts';
import { fromBase64Url } from './player/hero-code.ts';
import { cleanCopy, type HeroCopy } from './remote/kept.ts';
import { isStoryId } from './story/types.ts';

/**
 * A hero of the table's own on another device (ADR 0122). The code in a QR (`#hero-<code>`, the same
 * address as every hero's) carries who they are and what the book gives them, and the phone makes the
 * sheet itself: no network and no book are needed. The phones and a far TV are told of all the
 * table's own heroes by the same short words (`toldOwn`).
 */
export interface OwnCode {
  /** The book; only its name on a card of the TV, which is for a phone with a network. */
  readonly book: { readonly id: string } & Partial<
    Pick<Campaign, 'title' | 'accent' | 'lettering' | 'noDeathSaves' | 'mine'>
  >;
  /** What the book gives a hero, for a phone that does not have it. */
  readonly world: World | null;
  readonly own: OwnHero;
  /** What the hero comes with, for a phone the book cannot tell itself. */
  readonly start: Partial<HeroCopy> | null;
}

/** A hero in as few words as another device needs. */
type Told = Readonly<Record<'k' | 'n' | 'b' | 'f', string>> & {
  readonly s?: boolean;
  readonly t?: string;
};
const tell = (own: OwnHero, name = own.name): Told => ({
  ...{ k: own.key, n: name, b: own.build, f: faceName(own.face) },
  ...(own.shield === undefined ? {} : { s: own.shield }),
  ...(own.tale === undefined ? {} : { t: own.tale }),
});
export function untell(value: unknown): OwnHero | null {
  if (typeof value !== 'object' || value === null) return null;
  const { k, n, b, f, s, t } = value as Record<string, unknown>;
  return readOwn({ key: k, name: n, build: b, face: f, shield: s, tale: t });
}

const encode = (value: unknown): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

/** A code this long is still read from a screen (the library's own are up to 1,700). */
const LONGEST = 1700;

/** What the hero comes with, the most needed first, as much as the code has room for. */
function* packs(state: HeroCopy | undefined): Generator<Partial<HeroCopy> | null> {
  if (state) {
    const { about, coins, lasting, found, rises } = state;
    const some = {
      ...(rises?.length ? { rises } : {}),
      ...(about ? { about } : {}),
      ...(coins ? { coins } : {}),
      ...(lasting?.length ? { lasting } : {}),
    };
    if (found?.length) {
      yield { ...some, found };
      yield {
        ...some,
        found: found.map(({ id, name, ac }) => ({ id, name, ...(ac ? { ac } : {}) })),
      };
    }
    if (Object.keys(some).length) yield some;
    if (about) yield { about };
  }
  yield null;
}

/**
 * The code for a card on the TV, which is read from a sofa: who the hero is and nothing else. The
 * phone finds the book itself, and the master's book tells it the rest.
 */
export const seatCode = (campaign: Campaign, own: OwnHero): string =>
  encode([
    ...[2, bookOf(campaign.id), own.key, own.name, own.build, faceName(own.face)],
    ...(own.shield === undefined ? [] : [Number(own.shield)]),
  ]);

/** The code of an own hero with all a phone needs, a network or not. */
export function ownCode(campaign: Campaign, own: OwnHero): string {
  const world = worldOf(campaign);
  const head = {
    o: 1,
    c: [
      ...[bookOf(campaign.id), campaign.title, campaign.accent, campaign.lettering],
      // A story of the master's own: whose binding it wears, whose heroes go (ADR 0124).
      ...(campaign.mine ? [campaign.mine.wears, campaign.mine.from] : []),
    ],
    w: [
      world.level,
      Number(world.plain),
      Number(world.magic),
      Number(campaign.noDeathSaves === true),
      Number(world.armed),
    ],
    h: tell(own),
  };
  for (const start of packs(copyOf(campaign.id, own.key)?.state)) {
    const code = encode(start ? { ...head, p: start } : head);
    if (code.length <= LONGEST) return code;
  }
  return encode(head);
}

const text = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length <= max;

/** The few words of a card on the TV; the book is to be found on the phone's own shelf. */
function ofSeat([, id, k, n, b, f, s]: readonly unknown[]): OwnCode | null {
  const own = untell({ k, n, b, f, ...(s === undefined ? {} : { s: s === 1 }) });
  if (!own || !text(id, 64) || !/^[a-z0-9][a-z0-9-]*$/.test(id)) return null;
  return { book: { id }, world: null, own, start: null };
}

/** An own hero's code read field by field; null for a code of another kind. */
export function readOwnCode(code: string): OwnCode | null {
  let value: Record<string, unknown> | readonly unknown[];
  try {
    const words = new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(code));
    if (!words.startsWith('{"o":1,') && !words.startsWith('[2,')) return null;
    value = JSON.parse(words) as Record<string, unknown> | unknown[];
  } catch {
    return null;
  }
  if (Array.isArray(value)) return ofSeat(value as unknown[]);
  const { c, w, h, p } = value as Record<string, unknown>;
  const own = untell(h);
  if (!own || !Array.isArray(c) || !Array.isArray(w)) return null;
  const [id, title, accent, lettering, wears, from] = c as unknown[];
  const [level, plain, magic, gentle, armed] = w as unknown[];
  if (!text(id, 64) || !/^[a-z0-9][a-z0-9-]*$/.test(id) || !text(title, 200)) return null;
  if (!text(accent, 9) || !/^#[0-9a-fA-F]{3,8}$/.test(accent) || !text(lettering, 32)) return null;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 20) return null;
  return {
    book: {
      ...{ id, title, accent, lettering, noDeathSaves: gentle === 1 },
      ...(isStoryId(id) && text(wears, 64) && text(from, 64) ? { mine: { wears, from } } : {}),
    },
    world: { level, plain: plain === 1, magic: magic === 1, armed: armed === 1 },
    own,
    // The hit points are the hero's own, not the code's.
    start: typeof p === 'object' && p !== null ? cleanCopy({ ...p, hp: 0 }) : null,
  };
}

/** The table's own heroes for the phones and a far TV: the names as the table calls them. */
export const toldOwn = (campaign: Campaign): readonly Told[] =>
  (campaign.roster ?? campaign.heroes).flatMap((hero) =>
    hero.own ? [tell(hero.own, hero.name)] : [],
  );
export const readToldOwn = (value: unknown): readonly OwnHero[] =>
  Array.isArray(value) ? (value as unknown[]).slice(0, 12).flatMap((x) => untell(x) ?? []) : [];

// ---- What another device keeps of them ----

const saidKey = (campaign: string): string => `ownsaid:${campaign}`;
export const ownSaid = (campaign: string): readonly OwnHero[] =>
  readToldOwn(store.get<unknown>(saidKey(campaign), []));
/** Keeps the book's word; true when it says something new of anybody, or is the first one. */
export function hearOwn(campaign: string, heroes: readonly OwnHero[]): boolean {
  const next = JSON.stringify(heroes.map((own) => tell(own)));
  const was = store.get<unknown>(saidKey(campaign), null);
  if (was !== null && JSON.stringify(ownSaid(campaign).map((own) => tell(own))) === next)
    return false;
  store.set(saidKey(campaign), JSON.parse(next));
  return true;
}

/** Those a device knows of, the surest word first: its own table's, the book's, the code's. */
export function knownOwn(campaign: string, opened: OwnHero | null = null): readonly OwnHero[] {
  const all = [...ownHeroes(campaign), ...ownSaid(campaign), ...(opened ? [opened] : [])];
  return all.filter((own, i) => all.findIndex((x) => x.key === own.key) === i);
}

/** The book with the table's own heroes among its people, their faces looked up. */
export async function withOwn(
  campaign: Campaign,
  opened: OwnHero | null = null,
  world?: World,
): Promise<Campaign> {
  const known = knownOwn(campaign.id, opened);
  if (!known.length) return campaign;
  await meetFaces(known.map((own) => own.face)).catch(() => undefined);
  const heroes: Hero[] = known.map((own) => ownAsHero(campaign, own, world));
  const growth = withStrangers(campaign.growth ?? (world ? NO_BOOK : null), campaign, known);
  return { ...campaign, heroes: [...campaign.heroes, ...heroes], ...(growth ? { growth } : {}) };
}
