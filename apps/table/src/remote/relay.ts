import { readMove, type RemoteMove } from './field.ts';
import type { HeroStatus } from '../dm/fight-state.ts';
import type { PublicRoll } from '../link.ts';
import { readRemoteRoll, type RemoteRoll } from './message.ts';
import { readDevice, readRemoteStatus, type RemoteStatus } from './status.ts';
import { readRemoteConditions, type RemoteConditions } from './conditions.ts';
import type { Condition } from '../fight/conditions.ts';
import type { CardGrowth } from './growth.ts';
import { readRemoteKept, type RemoteKept } from './kept.ts';
import { readRemoteTable, type HeardTable, type RemoteTable } from './table.ts';
import { readTell, type Tell } from './tell.ts';
import { readSlice, type Slice } from '../story/slice.ts';
import { readScreenRoll, readScreenState, type RemoteScreen } from './screen.ts';
import type { TvState } from '../link.ts';

/**
 * The table's side of the relay (ADR 0077): the DM's book listens to its room, a player's card posts
 * a roll. Only the web version at an http(s) address uses it (the native apps load from their own
 * schemes); everything works without it, and nothing waits on it.
 */
function base(): string | null {
  // LTW Player on Android serves the table from this address inside the app: no relay there.
  if (!/^https?:$/.test(location.protocol) || location.hostname === 'appassets.androidplatform.net')
    return null;
  return `${location.origin}/relay/v1/rooms/`;
}

export const relayAvailable = (): boolean => base() !== null;

export interface RoomHandlers {
  readonly roll: (roll: PublicRoll) => void;
  /** Heroes' statuses (ADR 0078) of the book's `heroes`. */
  readonly status?: {
    readonly heroes: readonly string[];
    readonly take: (status: HeroStatus, device: string | null) => void;
  };
  /** Whether the book hears its room (offline Stage 1350): open, or dropped and reconnecting. */
  readonly link?: (up: boolean) => void;
  /** A call for a pause from someone at the table, without a name (offline Stage 1360). */
  readonly pause?: () => void;
  /** A player leads the figure of one of the book's `heroes` in its turn. */
  readonly move?: {
    readonly heroes: readonly string[];
    readonly take: (move: RemoteMove) => void;
  };
  /** A card's kept state of one of the book's `heroes`, or its asking for the book's copy (ADR 0088). */
  readonly kept?: {
    readonly heroes: readonly string[];
    readonly take: (heard: RemoteKept) => void;
    /** A card's path comes by the same road (ADR 0114): whether the message was one. */
    readonly growth?: (said: unknown) => boolean;
  };
}

/**
 * The book listens while it is open; the browser reconnects by itself after a drop. Each message
 * reads back before it is handed on: a roll, a hero's status, a call for a pause. Returns the
 * function that stops listening.
 */
export function listenRoom(room: string, campaign: string, on: RoomHandlers): () => void {
  const at = base();
  if (!at || typeof EventSource === 'undefined') return () => undefined;
  const source = new EventSource(`${at}${room}/events`);
  const { link, status, pause, kept, move } = on;
  if (link) {
    source.addEventListener('open', () => {
      link(true);
    });
    source.addEventListener('error', () => {
      link(false);
    });
  }
  source.addEventListener('roll', (event: MessageEvent<string>) => {
    try {
      const roll = readRemoteRoll(JSON.parse(event.data), campaign);
      if (roll) on.roll(roll);
    } catch {
      // Not a roll: ignored.
    }
  });
  if (status)
    source.addEventListener('status', (event: MessageEvent<string>) => {
      try {
        const said: unknown = JSON.parse(event.data);
        const heard = readRemoteStatus(said, campaign, status.heroes);
        if (heard) status.take(heard, readDevice(said));
      } catch {
        // Not a status: ignored.
      }
    });
  if (pause)
    source.addEventListener('pause', (event: MessageEvent<string>) => {
      try {
        const value = JSON.parse(event.data) as Record<string, unknown> | null;
        if (value?.['v'] === 1 && value['campaign'] === campaign) pause();
      } catch {
        // Not a call: ignored.
      }
    });
  if (move)
    source.addEventListener('move', (event: MessageEvent<string>) => {
      try {
        const heard = readMove(JSON.parse(event.data), campaign, move.heroes);
        if (heard) move.take(heard);
      } catch {
        // Not a move: ignored.
      }
    });
  if (kept)
    source.addEventListener('kept', (event: MessageEvent<string>) => {
      try {
        const said: unknown = JSON.parse(event.data);
        if (kept.growth?.(said)) return;
        const heard = readRemoteKept(said, campaign, kept.heroes);
        if (heard) kept.take(heard);
      } catch {
        // Not a kept state: ignored.
      }
    });
  return () => {
    source.close();
  };
}

/**
 * A card listens on its room's cards' side for its hero's conditions from the DM's fight
 * (offline Stage 1400, ADR 0084). Returns the function that stops listening.
 */
export function listenCards(
  room: string,
  campaign: string,
  hero: string,
  take: (heard: {
    readonly conditions: readonly Condition[];
    readonly concentrating: boolean;
  }) => void,
  /** The book's copy of this hero, given back (ADR 0088). */
  restore?: (heard: RemoteKept) => void,
  /** The table's level, its party and the heroes' names as the DM's book has them (ADR 0091). */
  table?: (heard: HeardTable) => void,
  /** The book's word of a named kind, for this hero or for all (ADR 0095). */
  tell?: (heard: {
    readonly kind: string;
    readonly body: Readonly<Record<string, unknown>>;
  }) => void,
): () => void {
  const at = base();
  if (!at || typeof EventSource === 'undefined') return () => undefined;
  const seat = new URLSearchParams({ campaign, hero });
  const source = new EventSource(`${at}${room}/cards?${seat.toString()}`);
  source.addEventListener('conditions', (event: MessageEvent<string>) => {
    try {
      const heard = readRemoteConditions(JSON.parse(event.data), campaign, hero);
      if (heard) take(heard);
    } catch {
      // Not a message for the cards: ignored.
    }
  });
  if (restore)
    source.addEventListener('restore', (event: MessageEvent<string>) => {
      try {
        const heard = readRemoteKept(JSON.parse(event.data), campaign, [hero]);
        if (heard?.state) restore(heard);
      } catch {
        // Not a copy: ignored.
      }
    });
  if (table)
    source.addEventListener('table', (event: MessageEvent<string>) => {
      try {
        const heard = readRemoteTable(JSON.parse(event.data), campaign, hero);
        if (heard) table(heard);
      } catch {
        // Not the table's word: ignored.
      }
    });
  if (tell)
    source.addEventListener('tell', (event: MessageEvent<string>) => {
      try {
        const heard = readTell(JSON.parse(event.data), campaign, hero);
        if (heard) tell(heard);
      } catch {
        // Not the book's word: ignored.
      }
    });
  return () => {
    source.close();
  };
}

/** The heroes' conditions from the book to the cards (ADR 0084): how many cards heard them. */
export function sendConditions(room: string, message: RemoteConditions): Promise<number | null> {
  return post(room, 'conditions', message);
}

/** The book's word to the cards (ADR 0095): how many cards heard it. */
export function sendTell(room: string, message: Tell): Promise<number | null> {
  return post(room, 'tell', message.to === null ? message : { ...message, v: 2 });
}

/** A card's kept state to the book, its asking for the book's copy (ADR 0088), or its path. */
export function sendKept(room: string, message: RemoteKept | CardGrowth): Promise<number | null> {
  return post(room, 'kept', message);
}

/** The book's copy of a hero back to the cards (ADR 0088): how many cards heard it. */
export function sendRestore(room: string, message: RemoteKept): Promise<number | null> {
  return post(room, 'restore', { ...message, v: 2 });
}

/** What the book shows, to the TVs on other devices (ADR 0092): how many screens heard it. */
export function sendScreen(room: string, message: RemoteScreen): Promise<number | null> {
  return post(room, 'screen', message);
}

/**
 * A TV on another device listens on its room's screens' side (offline Stage 1500, ADR 0092).
 * `link` says whether the stream is open. Returns the function that stops listening.
 */
export function listenScreen(
  room: string,
  campaign: string,
  on: {
    readonly state: (state: TvState) => void;
    readonly roll: (roll: PublicRoll) => void;
    /** What the book tells of a story this screen does not have, before each state (ADR 0124). */
    readonly story?: (story: Slice) => void;
    readonly link?: (up: boolean) => void;
  },
): () => void {
  const at = base();
  if (!at || typeof EventSource === 'undefined') return () => undefined;
  const source = new EventSource(`${at}${room}/tv`);
  source.addEventListener('open', () => on.link?.(true));
  source.addEventListener('error', () => on.link?.(false));
  source.addEventListener('screen', (event: MessageEvent<string>) => {
    try {
      const m = JSON.parse(event.data) as Record<string, unknown> | null;
      if (m?.['v'] !== 1 || m['campaign'] !== campaign) return;
      if (m['type'] === 'state') {
        const state = readScreenState(m['body'], campaign);
        const story = readSlice((m['body'] as { story?: unknown } | null)?.story, campaign);
        if (state && story) on.story?.(story);
        if (state) on.state(state);
      } else if (m['type'] === 'roll') {
        const roll = readScreenRoll(m['body'], campaign);
        if (roll) on.roll(roll);
      }
    } catch {
      // Not the book's screen: ignored.
    }
  });
  return () => {
    source.close();
  };
}

/** The table's level and the heroes' names from the book to the cards (ADR 0091). */
export function sendTable(room: string, message: RemoteTable): Promise<number | null> {
  return post(room, 'table', message);
}

/** What became of a sent roll: how many books heard it, or null when it did not get through. */
export function sendRoll(room: string, roll: RemoteRoll): Promise<number | null> {
  return post(room, 'rolls', roll);
}

/** A call for a pause (offline Stage 1360): the book only, never the hero; a roll's answer. */
export function sendPause(room: string, campaign: string): Promise<number | null> {
  return post(room, 'pause', { v: 1, campaign });
}

/** A hero's figure led to a square by its player; the book decides whether it goes there. */
export function sendMove(room: string, move: RemoteMove): Promise<number | null> {
  return post(room, 'move', move);
}

/** A hero's status to the table's book (ADR 0078); the same answer as a roll's. */
export function sendStatus(room: string, status: RemoteStatus): Promise<number | null> {
  return post(room, 'status', status);
}

/**
 * A signal that gives up after a while. `AbortSignal.timeout` where the browser has it; a timer
 * where it has not (Safari before 16, Chromium before 103 — offline Stage 1620).
 */
function within(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const stop = new AbortController();
  setTimeout(() => {
    stop.abort();
  }, ms);
  return stop.signal;
}

// v2 is required only for addressed posts. The new relay checks them and emits the existing
// v1 event. An old relay will reject the post. Never retry in broadcast format.
export type GiftDelivery = 'sent' | 'absent' | 'ambiguous' | 'unknown';
export async function sendPersonalGift(
  room: string,
  campaign: string,
  to: string,
  body: Tell['body'],
): Promise<GiftDelivery> {
  const result = await submit(room, 'tell', { v: 2, campaign, kind: 'gift', to, body });
  if (!result) return 'unknown';
  if (result.ambiguous) return 'ambiguous';
  return result.heard === 1 ? 'sent' : result.heard === 0 ? 'absent' : 'unknown';
}
async function post(room: string, path: string, body: unknown): Promise<number | null> {
  return (await submit(room, path, body))?.heard ?? null;
}
async function submit(
  room: string,
  path: string,
  body: unknown,
): Promise<{ heard: number; ambiguous: boolean } | null> {
  const at = base();
  if (!at || !navigator.onLine) return null;
  try {
    const response = await fetch(`${at}${room}/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: within(4000),
    });
    if (!response.ok) return null;
    const answer = (await response.json()) as { heard?: unknown; ambiguous?: unknown };
    const { heard } = answer;
    return typeof heard === 'number' && Number.isSafeInteger(heard) && heard >= 0
      ? { heard, ambiguous: answer.ambiguous === true }
      : null;
  } catch {
    return null;
  }
}
