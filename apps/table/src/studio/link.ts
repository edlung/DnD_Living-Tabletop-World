import { keepSheet, readSheet, studioSheet, type StudioSheet } from './sheets.ts';

/**
 * The table's side of the studio (ADR 0126, `apps/studio`): the master with the code's token, the player with
 * the pen of one hero. Everything the table does works without it; a page only asks whether it is there.
 */
export type JobKind = 'portrait' | 'story' | 'figure' | 'paths';
export interface Job {
  readonly state: 'busy' | 'done' | 'failed' | 'refused' | 'limit' | 'code';
  readonly at: number;
}
export interface Who {
  readonly name: string;
  readonly gender: 'm' | 'f';
  readonly build: string;
  /** What the client calls the build: the studio knows no classes. */
  readonly trade: string;
  readonly look: string;
  readonly idea: string;
  readonly tie: string;
}
export interface Made {
  readonly id: string;
  readonly book: string;
  readonly table: string;
  readonly stand: 'making' | 'offered' | 'taken' | 'seated';
  readonly who: Who | null;
  readonly portraits: readonly number[];
  readonly chosen: number | null;
  readonly story: { readonly about: string; readonly story: string; readonly tie: string } | null;
  readonly word: string;
  readonly seat: string;
  readonly jobs: Readonly<Partial<Record<JobKind, Job | null>>>;
  readonly left: Readonly<Partial<Record<JobKind, number>>>;
  readonly ties: readonly {
    readonly key: string;
    readonly kind: 'person' | 'place';
    readonly name: string;
  }[];
}
export interface MadeForMaster extends Made {
  readonly changed: number;
  readonly figure: boolean;
  readonly woven: {
    readonly bond: string;
    readonly arrival: string;
    readonly beginning: string;
    readonly paths: readonly unknown[];
  } | null;
}

/** `status` 0: nobody answered. */
export class StudioError extends Error {
  readonly status: number;
  constructor(status: number, why: string) {
    super(why);
    this.status = status;
  }
}

function root(): string | null {
  if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return null;
  // LTW Player on Android serves the table from inside the app: no studio there.
  if (location.hostname === 'appassets.androidplatform.net') return null;
  return `${location.origin}/studio`;
}

/** Who asks: the master by the token of this device, or the player by the pen of one hero. */
export type By = { readonly token: string } | { readonly pen: string } | null;

async function call<T>(
  path: string,
  by: By,
  method = 'GET',
  body?: unknown,
  waitMs = 20_000,
): Promise<T> {
  const at = root();
  if (!at) throw new StudioError(0, 'off');
  let answer: Response;
  // A network that is there and leads nowhere would hold a page for minutes. (`AbortSignal.timeout` is
  // younger than the oldest phone the table opens on.)
  const patience = new AbortController();
  const timer = window.setTimeout(() => {
    patience.abort();
  }, waitMs);
  try {
    answer = await fetch(`${at}/v1/${path}`, {
      ...{ method, cache: 'no-store', signal: patience.signal },
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(by && 'token' in by ? { authorization: `Bearer ${by.token}` } : {}),
        ...(by && 'pen' in by ? { 'x-studio-pen': by.pen } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new StudioError(0, 'away');
  } finally {
    window.clearTimeout(timer);
  }
  // A site without a studio answers with its own page.
  if (!answer.headers.get('content-type')?.includes('json')) throw new StudioError(0, 'off');
  const said = (await answer.json()) as T & { error?: string };
  if (!answer.ok) throw new StudioError(answer.status, said.error ?? '');
  return said;
}

let there: Promise<boolean> | null = null;
/** Whether this site has a studio: asked once a page, and again after a silence. */
export function studioThere(): Promise<boolean> {
  there ??= (async () => {
    const at = root();
    if (!at || !navigator.onLine) return false;
    const answer = await fetch(`${at}/healthz`, { cache: 'no-store' }).catch(() => null);
    return Boolean(answer?.ok && answer.headers.get('content-type')?.includes('json'));
  })().then((yes) => {
    if (!yes) there = null;
    return yes;
  });
  return there;
}

// ---- What this device holds: outside the table's state, so no saved file carries a key ----

const KEY = 'ltw-studio';
interface Held {
  readonly token?: string;
  readonly name?: string;
  /** The pens of the heroes invited here, to show their code again. */
  readonly pens?: Readonly<Record<string, string>>;
}
function held(): Held {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return typeof value === 'object' && value !== null ? value : {};
  } catch {
    return {};
  }
}
function hold(next: Held): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Without a store the code is asked for again.
  }
}
export const masterKey = (): { readonly token: string } | null => {
  const { token } = held();
  return typeof token === 'string' && token ? { token } : null;
};
export const penOf = (id: string): string | null => held().pens?.[id] ?? null;
export const forgetKey = (): void => {
  const { pens } = held();
  hold(pens ? { pens } : {});
};

// ---- The master ----

export async function enterCode(code: string): Promise<{ name: string; left: number }> {
  const said = await call<{ token: string; name: string; left: number }>('enter', null, 'POST', {
    code,
  });
  hold({ ...held(), token: said.token, name: said.name });
  return said;
}
const mine = (): By => {
  const key = masterKey();
  if (!key) throw new StudioError(401, 'token');
  return key;
};
export const codeLeft = (): Promise<{ name: string; left: number; funded: boolean }> =>
  call('table', mine());
export const heroesOf = async (table: string): Promise<readonly MadeForMaster[]> =>
  (
    await call<{ heroes: readonly MadeForMaster[] }>(
      `heroes?table=${encodeURIComponent(table)}`,
      mine(),
    )
  ).heroes;
export async function invite(table: string): Promise<{ id: string; pen: string }> {
  const made = await call<{ id: string; pen: string }>('heroes', mine(), 'POST', { table });
  hold({ ...held(), pens: { ...held().pens, [made.id]: made.pen } });
  return made;
}
export const masterDoes = (
  id: string,
  what: 'take' | 'back' | 'figure' | 'paths' | 'seat',
  body: Readonly<Record<string, string>> = {},
): Promise<MadeForMaster> => call(`heroes/${id}/${what}`, mine(), 'POST', body);
export const letGo = (id: string): Promise<unknown> => call(`heroes/${id}`, mine(), 'DELETE');

// ---- The player with the pen ----

export const madeSoFar = (id: string, by: By): Promise<Made> => call(`heroes/${id}`, by);
export const writeDown = (
  id: string,
  by: By,
  what: {
    readonly who?: Who;
    readonly chosen?: number;
    readonly story?: { readonly about: string; readonly story: string };
  },
): Promise<Made> => call(`heroes/${id}`, by, 'PUT', what);
export const playerDoes = (
  id: string,
  by: By,
  what: 'portrait' | 'story' | 'offer',
): Promise<Made> => call(`heroes/${id}/${what}`, by, 'POST', {});

/** The address of an invitation: `make-<id>.<pen>`, with the table's room after it like every code. */
export const inviteFragment = (id: string, pen: string): string => `make-${id}.${pen}`;
export function readInvite(fragment: string): { readonly id: string; readonly pen: string } | null {
  const found = /^#?make-([0-9a-f]{32})\.([A-Za-z0-9_-]{22})$/.exec(fragment);
  return found?.[1] && found[2] ? { id: found[1], pen: found[2] } : null;
}

// ---- Every device ----

/** The master's sheet of a hero who sits down: with the other side of it. */
export const sheetOf = (made: MadeForMaster): StudioSheet | null =>
  readSheet({
    ...{ id: made.id, book: made.book, figure: made.figure },
    ...{ about: made.story?.about, story: made.story?.story },
    ...(made.woven
      ? {
          paths: made.woven.paths,
          mine: {
            ...{ bond: made.woven.bond, arrival: made.woven.arrival },
            beginning: made.woven.beginning,
          },
        }
      : {}),
  });

/** A page that opens waits this long for a hero it has never met, and not at all for one it knows. */
const MEET_MS = 5_000;
async function ask(id: string): Promise<StudioSheet | null> {
  const told = readSheet(await call<unknown>(`heroes/${id}`, null, 'GET', undefined, MEET_MS));
  return told ? keepSheet(told) : null;
}

/**
 * Makes sure this device knows a hero of the studio. One it knows is answered at once; when the figure was
 * not ready it is asked about beside the page, and the next opening has it.
 */
export async function meetStudio(id: string): Promise<StudioSheet | null> {
  const kept = studioSheet(id);
  if (kept) {
    if (!kept.figure) void ask(id).catch(() => undefined);
    return kept;
  }
  return ask(id).catch(() => null);
}
