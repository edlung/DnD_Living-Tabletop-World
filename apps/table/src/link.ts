import { bookOf } from './groups.ts';
import { current, remember } from './tv/frames.ts';
import type { Condition } from './fight/conditions.ts';
import type { DeathSaves } from './fight/rules.ts';
import type { OwnHero } from './own-heroes.ts';
import type { RollResult } from './roll.ts';
export { current } from './tv/frames.ts';

/**
 * What the TV shows, and how the DM's book tells it (docs/OFFLINE_TABLE_PLAN.md §3). No server: the
 * TV is a second window of the DM's own device (a cable, AirPlay or a cast to the TV). Messages go
 * to the window the book opened (postMessage), to every other tab of this browser
 * (BroadcastChannel) and to this tab's own listeners; the last state is remembered, so a TV opened
 * later shows what the table already sees. The TV never receives the DM's text: only what the DM
 * sends it.
 */
export interface Fighter {
  readonly id: string;
  readonly name: string;
  readonly side: 'party' | 'hostile' | 'neutral';
  readonly img: string | null;
  readonly x: number;
  readonly y: number;
  readonly init: number;
  readonly hp: number | null;
  readonly maxHp: number | null;
  readonly ac: number | null;
  /** Offline Stage 1340 (ADR 0078); a fight saved before it has none of these. */
  /** What the figure is in the book and its key there: a joined copy keeps its foe's key. */
  readonly kind?: 'hero' | 'foe' | 'person';
  readonly source?: string;
  readonly temp?: number;
  readonly conditions?: readonly Condition[];
  readonly concentrating?: boolean;
  /** A hero's death saving throws as the phone last told them, and when it told. */
  readonly saves?: DeathSaves;
  readonly heard?: number;
  /** The DM keeps this hero's hit points in the fight: no phone tells them (offline Stage 1440). */
  readonly byDm?: boolean;
  readonly manual?: boolean;
  readonly walked?: number;
  readonly lastMove?: number;
  readonly dash?: boolean;
}

/** A line of the fight's log; a public one may be shown on the TV. */
export interface LogLine {
  readonly round: number;
  readonly text: string;
  readonly public?: boolean;
  /** Damage `amount` dealt by `by` to `to` (fighters' ids), for the summary. */
  readonly by?: string;
  readonly to?: string;
  readonly amount?: number;
  readonly fell?: string;
  /** The amount was told to a hero whose phone keeps the hit points: said, not yet taken. */
  readonly declared?: boolean;
  readonly hurtId?: string;
  /** Hit points actually lost to this declaration, including zero when absorbed or declined. */
  readonly accepted?: number;
  /** Hit points the phone of `to` took off, as its status told (playtest 2026-12-09, finding 12). */
  readonly lost?: number;
}

export interface FightState {
  readonly encounter: string;
  readonly round: number;
  readonly turn: number;
  readonly fighters: readonly Fighter[];
  readonly log?: readonly LogLine[];
  /** Offers cancelled on this DM device while their phone could still be offline. */
  readonly withdrawn?: readonly { readonly id: string; readonly hero: string }[];
  /** The last public line, for the TV. */
  readonly event?: string | null;
  /** The last blows, for the TV: on whom and from whom, never how hard (`remote/struck.ts`). */
  readonly struck?: Struck;
}
export interface Struck {
  /** Grows with every blow of a round. */
  readonly n: number;
  readonly last: readonly { readonly at: string; readonly by?: string }[];
}

export type TvView =
  | { readonly kind: 'cover' }
  | { readonly kind: 'black' }
  | { readonly kind: 'title'; readonly chapter: number }
  /** `plate`: a painting of the book's own for this moment (`grimoire/look.ts`), beside the place. */
  | { readonly kind: 'scene'; readonly place: string; readonly plate?: string }
  | { readonly kind: 'portrait'; readonly person: string }
  | { readonly kind: 'item'; readonly item: string }
  | { readonly kind: 'map'; readonly here: string | null }
  /** `page`: which page of a long handout, from 0 (`handout-pages.ts`). */
  | { readonly kind: 'handout'; readonly handout: string; readonly page?: number }
  /** A card of words about the table's own evenings (offline Stage 1610, `dm/told.ts`). */
  | {
      readonly kind: 'told';
      readonly mark: 'last' | 'tonight' | 'story';
      readonly title: string;
      readonly lines: readonly string[];
      readonly place: string | null;
      /** Who played, for a screen that draws their faces. */
      readonly heroes?: readonly string[];
    }
  /**
   * The heroes' cards laid out for the players to sit down (`grimoire/`, step 3): who plays, and
   * whose phone is here already. A screen that does not know it shows the cover.
   */
  | {
      readonly kind: 'seats';
      readonly heroes: readonly string[];
      readonly ready: readonly string[];
    }
  | { readonly kind: 'fight'; readonly fight: FightState };

/** "Roll Athletics": a call to the table laid over the picture, without the difficulty. */
export interface CheckCall {
  readonly title: string;
  readonly detail: string;
}

/**
 * Who sits at the table, told to a screen of another device, which keeps nothing of it (ADR 0122): the
 * party, the names the table gave, and the heroes the book does not know.
 */
export interface Company {
  readonly who: readonly string[];
  readonly names: Readonly<Record<string, string>>;
  readonly own: readonly OwnHero[];
}

export interface TvState {
  readonly company?: Company;
  readonly campaign: string;
  readonly view: TvView;
  readonly call: CheckCall | null;
  readonly seq: number;
  /** What was shown before was a slip: whoever or whatever came with it leaves the table too. */
  readonly undone?: true;
  /** An evening begins or goes on: whoever stood on the table last time has left it. */
  readonly fresh?: true;
}

export interface PublicRoll {
  readonly hero?: string;
  readonly combat?: true;
  readonly askId?: string;
  readonly campaign: string;
  readonly result: RollResult;
  /** A player's roll from the relay (ADR 0077): whose it is, and what is rolled, for the TV. */
  readonly who?: string;
  readonly title?: string;
  /** A real die fell on the real table: the screen says the number and throws nothing. */
  readonly told?: true;
}

type Message =
  | { readonly ltw: 'offline-table'; readonly type: 'state'; readonly state: TvState }
  | { readonly ltw: 'offline-table'; readonly type: 'roll'; readonly roll: PublicRoll }
  | { readonly ltw: 'offline-table'; readonly type: 'hello'; readonly campaign: string }
  | { readonly ltw: 'offline-table'; readonly type: 'beat'; readonly campaign: string };

const MARK = 'offline-table';
const bus = new EventTarget();
const channels = new Map<string, BroadcastChannel>();
function channelFor(group: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  const existing = channels.get(group);
  if (existing) return existing;
  const channel = new BroadcastChannel('ltw-offline:' + group);
  channel.addEventListener('message', (event: MessageEvent) => {
    if (isMessage(event.data) && groupOfMessage(event.data) === group) receive(event.data);
  });
  channels.set(group, channel);
  return channel;
}
function groupOfMessage(message: Message): string {
  if (message.type === 'state') return message.state.campaign;
  if (message.type === 'roll') return message.roll.campaign;
  return message.campaign;
}
const tvWindows = new Map<string, Window>();
const beats = new Map<string, number>();
let nativeBook: string | null = null;

function isMessage(data: unknown): data is Message {
  return typeof data === 'object' && data !== null && (data as { ltw?: unknown }).ltw === MARK;
}

/**
 * LTW DM on an iPad (offline Stage 1230): the app's shell shows this book's TV screen on the external
 * screen in a web view of its own, where window messages and the broadcast channel do not reach;
 * the shell carries the messages both ways (`table-state` out, `table` in), unread.
 */
interface NativeShell {
  readonly app: string;
  readonly features: readonly string[];
  post(message: unknown): void;
}
function nativeShell(): NativeShell | null {
  const shell = (window as { ltwNative?: NativeShell }).ltwNative;
  return shell?.features.includes('table-tv') ? shell : null;
}

/** The DM's book tells LTW DM which book's TV screen its external screen shows. */
export function showBookOnNativeTv(book: string): void {
  const shell = nativeShell();
  // The shell knows books, not their groups (offline Stage 1600): the screen follows the state.
  if (shell?.app === 'dm') {
    nativeBook = book;
    shell.post({ type: 'table-tv', book: bookOf(book) });
    const state = current(book);
    if (state)
      shell.post({
        type: 'table-state',
        data: JSON.stringify({ ltw: MARK, type: 'state', state }),
      });
  }
}

window.addEventListener('ltw-native', (event: Event) => {
  const detail = (event as CustomEvent<unknown>).detail as {
    type?: unknown;
    data?: unknown;
  } | null;
  if (detail?.type !== 'table' || typeof detail.data !== 'string') return;
  try {
    const message: unknown = JSON.parse(detail.data);
    if (isMessage(message)) {
      // Bundled iOS shells open the base book on the wired display. Only the shell's
      // direct message can select its group; ordinary browser TVs keep their own address.
      if (
        message.type === 'state' &&
        nativeShell()?.app === 'tv' &&
        location.hash.startsWith('#tv-') &&
        bookOf(location.hash.slice(4)) === bookOf(message.state.campaign) &&
        location.hash !== '#tv-' + message.state.campaign
      ) {
        remember(message.state);
        location.replace('#tv-' + message.state.campaign);
      } else receive(message, true);
    }
  } catch {
    // Not a table message: ignored.
  }
});

/**
 * A TV on another device (offline Stage 1500, ADR 0092): the book hands each state and roll to
 * `far`, which sends it over the relay; a far screen hands what it heard back through `fromFar`.
 */
let far:
  | ((message: { type: 'state'; state: TvState } | { type: 'roll'; roll: PublicRoll }) => void)
  | null = null;
export function sendFar(to: typeof far): void {
  far = to;
}
export function fromFar(heard: { state: TvState } | { roll: PublicRoll }): void {
  if ('state' in heard) receive({ ltw: MARK, type: 'state', state: heard.state });
  else receive({ ltw: MARK, type: 'roll', roll: heard.roll });
}

function send(message: Message): void {
  if (message.type === 'state' || message.type === 'roll') far?.(message);
  channelFor(groupOfMessage(message))?.postMessage(message);
  nativeShell()?.post({ type: 'table-state', data: JSON.stringify(message) });
  for (const target of [tvWindows.get(groupOfMessage(message)), window.opener as Window | null]) {
    try {
      if (target && !target.closed) target.postMessage(message, location.origin);
    } catch {
      // A closed or foreign window: the other transports still carry it.
    }
  }
}

/** A message can arrive twice (the opened window and the channel): each is taken once. */
const seen = new Set<string>();
function fresh(id: string): boolean {
  if (seen.has(id)) return false;
  seen.add(id);
  if (seen.size > 200) seen.delete(seen.values().next().value ?? '');
  return true;
}

function receive(message: Message, fromShell = false): void {
  if (message.type === 'state') {
    if (
      !fresh(
        `state:${message.state.campaign}:${String(message.state.seq)}:${JSON.stringify(message.state.view).length}`,
      )
    )
      return;
    remember(message.state);
    bus.dispatchEvent(new CustomEvent('state', { detail: message.state }));
  } else if (message.type === 'roll') {
    if (!fresh(`roll:${message.roll.campaign}:${message.roll.result.id}`)) return;
    bus.dispatchEvent(new CustomEvent('roll', { detail: message.roll }));
  } else {
    const group = fromShell && nativeBook ? nativeBook : message.campaign;
    if (!group) return;
    if (message.type === 'hello' && (location.hash === '#dm-' + group || fromShell)) {
      const state = current(group);
      if (state) send({ ltw: MARK, type: 'state', state });
    }
    beats.set(group, Date.now());
    bus.dispatchEvent(new CustomEvent('beat', { detail: group }));
  }
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.origin === location.origin && isMessage(event.data)) receive(event.data);
});

/** The DM sends a picture to the TV (and to the small table in the book). */
export function show(
  campaign: string,
  view: TvView,
  call: CheckCall | null = null,
  mark?: 'undone' | 'fresh',
): TvState {
  const state: TvState = {
    ...{ campaign, view, call, seq: (current(campaign)?.seq ?? 0) + 1 },
    ...(mark ? { [mark]: true } : {}),
  };
  remember(state);
  send({ ltw: MARK, type: 'state', state });
  bus.dispatchEvent(new CustomEvent('state', { detail: state }));
  return state;
}

/** A roll for everyone: thrown on the TV over its dimmed picture. */
export function rollOnTable(roll: PublicRoll): void {
  // A player's roll may come to two tabs of the book at once (ADR 0077): thrown once.
  if (!fresh(`roll:${roll.campaign}:${roll.result.id}`)) return;
  if (roll.askId) {
    const publicRoll = { ...roll };
    delete publicRoll.askId;
    roll = publicRoll;
  }
  send({ ltw: MARK, type: 'roll', roll });
  bus.dispatchEvent(new CustomEvent('roll', { detail: roll }));
}

export function onState(group: string, listener: (state: TvState) => void): () => void {
  channelFor(group);
  const handler = (event: Event) => {
    const state = (event as CustomEvent<TvState>).detail;
    if (state.campaign === group) listener(state);
  };
  bus.addEventListener('state', handler);
  return () => {
    bus.removeEventListener('state', handler);
  };
}

export function onRoll(group: string, listener: (roll: PublicRoll) => void): () => void {
  channelFor(group);
  const handler = (event: Event) => {
    const roll = (event as CustomEvent<PublicRoll>).detail;
    if (roll.campaign === group) listener(roll);
  };
  bus.addEventListener('roll', handler);
  return () => {
    bus.removeEventListener('roll', handler);
  };
}

/** Whether a TV window answered in the last few seconds. */
export const tvAnswers = (group: string): boolean => Date.now() - (beats.get(group) ?? 0) < 6000;

/** The TV's side: says hello, then keeps saying it is there. */
export function startTvBeacon(campaign: string): () => void {
  send({ ltw: MARK, type: 'hello', campaign });
  const timer = window.setInterval(() => {
    send({ ltw: MARK, type: 'beat', campaign });
  }, 2000);
  return () => {
    window.clearInterval(timer);
  };
}

/**
 * Opens the TV as a second window. Where the browser knows the screens (Window Management API),
 * the window opens on the screen that is not this one: the TV. Returns false when the browser
 * refused a new window (the page then offers the TV in this tab).
 */
export async function openTvWindow(campaign: string): Promise<boolean> {
  const url = `${location.href.split('#')[0] ?? ''}#tv-${campaign}`;
  let features = 'popup,width=1280,height=720';
  const screens = window as unknown as {
    getScreenDetails?: () => Promise<{
      screens: readonly {
        isPrimary: boolean;
        availLeft: number;
        availTop: number;
        availWidth: number;
        availHeight: number;
      }[];
      currentScreen: { availLeft: number };
    }>;
  };
  try {
    if (screens.getScreenDetails) {
      const details = await screens.getScreenDetails();
      const tv = details.screens.find((s) => s.availLeft !== details.currentScreen.availLeft);
      if (tv) {
        features = `popup,left=${String(tv.availLeft)},top=${String(tv.availTop)},width=${String(tv.availWidth)},height=${String(tv.availHeight)}`;
      }
    }
  } catch {
    // Refused or unknown: an ordinary window the DM drags to the TV.
  }
  const opened = window.open(url, 'ltw-tv-' + campaign, features);
  if (opened) tvWindows.set(campaign, opened);
  return opened !== null;
}
