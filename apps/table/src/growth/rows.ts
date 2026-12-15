import {
  MEMO_MAX,
  type Growth,
  type GrowthPath,
  type GrowthRows,
  type HeroRow,
  type Memo,
  type Pact,
  type PactRow,
} from './types.ts';

/**
 * The rules of a hero's path and of two heroes' word (ADR 0114), without a screen: what can be
 * written next, what a step back takes off, which of two records is the newer, and how a record
 * from a phone, a state file or an older book is read anew. Each step needs the one before it: a
 * deed opens its path, a chosen path gives its technique, the technique used once can be handed
 * on; a word is given, kept — or broken and mended — and gives one joint move.
 */
export type HeroStage = 'deed' | 'choose' | 'skill' | 'gift' | 'done';
export type PactStage = 'ask' | 'trial' | 'mend' | 'move' | 'done';

export function heroStage(row: HeroRow | undefined): HeroStage {
  if (!row?.deeds || Object.keys(row.deeds).length === 0) return 'deed';
  if (!row.chosen) return 'choose';
  if (!row.used) return 'skill';
  return row.gift ? 'done' : 'gift';
}

export function pactStage(row: PactRow | undefined): PactStage {
  if (!row?.pact) return 'ask';
  if (row.used) return 'done';
  if (row.kept) return 'move';
  return row.strain ? 'mend' : 'trial';
}

/** The joint move of a pair: another one when the word broke and was mended. */
export function moveOf(
  pact: Pact,
  row: PactRow | undefined,
): { readonly title: string; readonly trial: string; readonly effect: string } {
  return row?.strain ? pact.mended : pact;
}

export function chosenPath(
  growth: Growth,
  hero: string,
  row: HeroRow | undefined,
): GrowthPath | undefined {
  return growth.heroes[hero]?.paths.find((path) => path.key === row?.chosen);
}

/** What is being written: about a hero, or about a pair. */
export type Writing =
  | { readonly kind: 'deed'; readonly hero: string; readonly path: string }
  | { readonly kind: 'use' | 'gift'; readonly hero: string }
  | { readonly kind: 'pact' | 'strain' | 'keep' | 'duet'; readonly pair: string };

export type Step =
  | (Writing & { readonly text: string })
  | { readonly kind: 'choose'; readonly hero: string; readonly path: string }
  | { readonly kind: 'back'; readonly hero: string }
  | { readonly kind: 'back'; readonly pair: string };

/** Why a step was not taken: nothing written, the same words twice, or not its turn. */
export type Refusal = 'empty' | 'same' | 'closed';

export const cleanText = (text: string): string =>
  text.replace(/\s+/g, ' ').trim().slice(0, MEMO_MAX).trim();

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

const memo = (text: string, page: string | undefined): Memo => ({
  text,
  ...(page ? { page } : {}),
});

/** Never back: a device whose clock is behind still makes its change the newest. */
const later = (row: { readonly at: number } | undefined, now: number): number =>
  Math.max(now, (row?.at ?? 0) + 1);

/** Whether a thing can be written now; a path's deed stays open to the other path until the use. */
export function canWrite(growth: Growth, rows: GrowthRows, what: Writing): boolean {
  if (what.kind === 'deed') {
    const row = rows.heroes[what.hero];
    const known = growth.heroes[what.hero]?.paths.some((path) => path.key === what.path);
    return known === true && !row?.used && !row?.deeds?.[what.path];
  }
  if ('hero' in what)
    return heroStage(rows.heroes[what.hero]) === (what.kind === 'use' ? 'skill' : 'gift');
  if (!growth.pacts[what.pair]) return false;
  const stage = pactStage(rows.pacts[what.pair]);
  switch (what.kind) {
    case 'pact':
      return stage === 'ask';
    case 'strain':
      return stage === 'trial';
    case 'keep':
      return stage === 'trial' || stage === 'mend';
    case 'duet':
      return stage === 'move';
  }
}

/** A path can be chosen once its own deed was played, and changed until the technique is used. */
export function canChoose(row: HeroRow | undefined, path: string): boolean {
  return Boolean(row?.deeds?.[path]) && !row?.used && row?.chosen !== path;
}

type Deeds = NonNullable<HeroRow['deeds']>;

/** A record of what there is: a field with nothing in it is left out. `take` sets the time. */
const heroRow = (
  deeds: Deeds = {},
  chosen?: string,
  used?: Memo,
  gift?: Memo,
  at = 0,
): HeroRow => ({
  at,
  ...(Object.keys(deeds).length ? { deeds } : {}),
  ...(chosen ? { chosen } : {}),
  ...(used ? { used } : {}),
  ...(gift ? { gift } : {}),
});

const pactRow = (pact?: Memo, strain?: Memo, kept?: Memo, used?: Memo, at = 0): PactRow => ({
  at,
  ...(pact ? { pact } : {}),
  ...(strain ? { strain } : {}),
  ...(kept ? { kept } : {}),
  ...(used ? { used } : {}),
});

type HeroStep = Extract<Step, { hero: string }>;
type PactStep = Extract<Step, { pair: string }>;

function heroAfter(row: HeroRow | undefined, step: HeroStep, page?: string): HeroRow | Refusal {
  const { deeds, chosen, used, gift } = row ?? { at: 0 };
  // The last thing written comes off first: the gift, the technique's use, the choice, a deed.
  if (step.kind === 'back') {
    if (gift) return heroRow(deeds, chosen, used);
    if (used) return heroRow(deeds, chosen);
    if (chosen) return heroRow(deeds);
    return deeds ? heroRow(Object.fromEntries(Object.entries(deeds).slice(0, -1))) : 'closed';
  }
  if (step.kind === 'choose') return heroRow(deeds, step.path);
  const text = cleanText(step.text);
  if (!text) return 'empty';
  if (step.kind !== 'deed')
    return step.kind === 'use'
      ? heroRow(deeds, chosen, memo(text, page))
      : heroRow(deeds, chosen, used, memo(text, page));
  // Two paths, two deeds: the same words are the same deed.
  if (Object.values(deeds ?? {}).some((deed) => same(deed.text, text))) return 'same';
  return heroRow({ ...deeds, [step.path]: memo(text, page) }, chosen);
}

function pactAfter(row: PactRow | undefined, step: PactStep, page?: string): PactRow | Refusal {
  const { pact, strain, kept, used } = row ?? { at: 0 };
  if (step.kind === 'back') {
    if (used) return pactRow(pact, strain, kept);
    if (kept) return pactRow(pact, strain);
    if (strain) return pactRow(pact);
    return pact ? pactRow() : 'closed';
  }
  const text = cleanText(step.text);
  if (!text) return 'empty';
  if (step.kind === 'duet') return pactRow(pact, strain, kept, memo(text, page));
  // The promise, what broke it and how it was kept are three moments, not one.
  if ([pact, strain].some((earlier) => earlier && same(earlier.text, text))) return 'same';
  if (step.kind === 'pact') return pactRow(memo(text, page));
  return step.kind === 'strain'
    ? pactRow(pact, memo(text, page))
    : pactRow(pact, strain, memo(text, page));
}

/** Whether there is anything to take back. */
export const canGoBack = (row: HeroRow | PactRow | undefined): boolean =>
  row !== undefined && Object.keys(row).some((key) => key !== 'at');

/** The records after a step, or why it was not taken. */
export function take(
  growth: Growth,
  rows: GrowthRows,
  step: Step,
  now: number,
  page?: string,
): GrowthRows | Refusal {
  if (step.kind === 'choose') {
    if (!canChoose(rows.heroes[step.hero], step.path)) return 'closed';
  } else if (step.kind !== 'back' && !canWrite(growth, rows, step)) return 'closed';
  if ('pair' in step) {
    const row = rows.pacts[step.pair];
    const next = pactAfter(row, step, page);
    return typeof next === 'string'
      ? next
      : { ...rows, pacts: { ...rows.pacts, [step.pair]: { ...next, at: later(row, now) } } };
  }
  const row = rows.heroes[step.hero];
  const next = heroAfter(row, step, page);
  return typeof next === 'string'
    ? next
    : { ...rows, heroes: { ...rows.heroes, [step.hero]: { ...next, at: later(row, now) } } };
}

const record = (x: unknown): Record<string, unknown> | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;

const PAGE = /^[a-z0-9][a-z0-9-]{0,79}$/;

function readMemo(value: unknown): Memo | undefined {
  const m = record(value);
  if (typeof m?.['text'] !== 'string') return undefined;
  const text = cleanText(m['text']);
  const page = m['page'];
  return text
    ? memo(text, typeof page === 'string' && PAGE.test(page) ? page : undefined)
    : undefined;
}

const DAY = 86_400_000;

const readAt = (value: unknown, now: number): number | null =>
  // More than a day ahead of this device's clock it would outrank every later change.
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= now + DAY
    ? value
    : null;

/** A hero's record read anew: known paths only, each step only after the one before it. */
export function readHeroRow(
  growth: Growth,
  hero: string,
  value: unknown,
  now: number = Date.now(),
): HeroRow | null {
  const v = record(value);
  const at = readAt(v?.['at'], now);
  const paths = growth.heroes[hero]?.paths;
  if (!v || at === null || !paths) return null;
  const written = record(v['deeds']) ?? {};
  const deeds: Record<string, Memo> = {};
  // In the order they were written; a path the book no longer has is left out.
  for (const key of Object.keys(written)) {
    const deed = paths.some((path) => path.key === key) ? readMemo(written[key]) : undefined;
    if (deed) deeds[key] = deed;
  }
  const chosen = typeof v['chosen'] === 'string' && deeds[v['chosen']] ? v['chosen'] : undefined;
  const used = chosen ? readMemo(v['used']) : undefined;
  return heroRow(deeds, chosen, used, used ? readMemo(v['gift']) : undefined, at);
}

export function readPactRow(
  growth: Growth,
  pair: string,
  value: unknown,
  now: number = Date.now(),
): PactRow | null {
  const v = record(value);
  const at = readAt(v?.['at'], now);
  if (!v || at === null || !growth.pacts[pair]) return null;
  const pact = readMemo(v['pact']);
  const strain = pact ? readMemo(v['strain']) : undefined;
  const kept = pact ? readMemo(v['kept']) : undefined;
  return pactRow(pact, strain, kept, kept ? readMemo(v['used']) : undefined, at);
}

/** Records from the device's storage or another device, each read anew. */
export function readRows(growth: Growth, value: unknown, now: number = Date.now()): GrowthRows {
  const v = record(value);
  const heroes: Record<string, HeroRow> = {};
  const pacts: Record<string, PactRow> = {};
  for (const [key, row] of Object.entries(record(v?.['heroes']) ?? {})) {
    const read = readHeroRow(growth, key, row, now);
    if (read) heroes[key] = read;
  }
  for (const [key, row] of Object.entries(record(v?.['pacts']) ?? {})) {
    const read = readPactRow(growth, key, row, now);
    if (read) pacts[key] = read;
  }
  return { heroes, pacts };
}

/**
 * This device's own records. One written while its clock ran more than a day ahead is dated now,
 * once: the other device would not take such a time, and a clock put right must not cost the words.
 */
export function readOwn(
  growth: Growth,
  value: unknown,
  now: number = Date.now(),
): { readonly rows: GrowthRows; readonly mended: boolean } {
  let mended = false;
  const dated = (kind: unknown): Record<string, unknown> =>
    Object.fromEntries(
      Object.entries(record(kind) ?? {}).map(([key, row]) => {
        const at = record(row)?.['at'];
        if (typeof at !== 'number' || at <= now + DAY) return [key, row];
        mended = true;
        return [key, { ...record(row), at: now }];
      }),
    );
  const v = record(value);
  const own = { heroes: dated(v?.['heroes']), pacts: dated(v?.['pacts']) };
  return { rows: readRows(growth, own, now), mended };
}

const texts = (row: HeroRow | PactRow): string =>
  JSON.stringify(row, (key, value: unknown) =>
    key === 'at' || key === 'page' ? undefined : value,
  );

/** The newer records of one kind win, one by one; the keys of those whose words changed. */
function mergeKind<Row extends HeroRow | PactRow>(
  mine: Readonly<Record<string, Row>>,
  heard: Readonly<Record<string, Row>>,
  page: string | undefined,
  since: number,
): { readonly rows: Readonly<Record<string, Row>>; readonly changed: readonly string[] } {
  const rows = { ...mine };
  const changed: string[] = [];
  for (const [key, row] of Object.entries(heard)) {
    const old = rows[key];
    if (old && old.at >= row.at) continue;
    if (!old || texts(old) !== texts(row)) changed.push(key);
    rows[key] = placed(row, old, row.at >= since ? page : undefined);
  }
  return { rows, changed };
}

/**
 * Two devices' records as one. A scene kept beside words that did not change stays (only the DM's
 * device knows it); words new here take the scene the book is open at, unless they were written
 * before `since`: a phone may bring last week's.
 */
export function merge(
  mine: GrowthRows,
  heard: GrowthRows,
  page?: string,
  since = 0,
): {
  readonly rows: GrowthRows;
  readonly heroes: readonly string[];
  readonly pacts: readonly string[];
} {
  const heroes = mergeKind(mine.heroes, heard.heroes, page, since);
  const pacts = mergeKind(mine.pacts, heard.pacts, page, since);
  return {
    rows: { heroes: heroes.rows, pacts: pacts.rows },
    heroes: heroes.changed,
    pacts: pacts.changed,
  };
}

/** Each memo with its scene: the one it had, or the one the book is open at now. */
function placed<Row extends HeroRow | PactRow>(row: Row, old: Row | undefined, page?: string): Row {
  const place = (now: Memo, before: Memo | undefined): Memo => {
    if (now.page) return now;
    return before?.text === now.text ? before : memo(now.text, page);
  };
  const was = (old ?? {}) as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === 'deeds') {
      const deeds = value as Readonly<Record<string, Memo>>;
      const before = (was['deeds'] ?? {}) as Readonly<Record<string, Memo>>;
      next[key] = Object.fromEntries(
        Object.entries(deeds).map(([path, deed]) => [path, place(deed, before[path])]),
      );
    } else if (typeof value === 'object') next[key] = place(value as Memo, was[key] as Memo);
    else next[key] = value;
  }
  return next as unknown as Row;
}

const DEEDS: Readonly<Record<string, Memo>> = {};

/** How many steps a record holds: fewer than before is a step taken back. */
export function stepsIn(row: HeroRow | PactRow | undefined): number {
  const { deeds, ...rest } = (row ?? { at: 0 }) as HeroRow;
  return Object.keys(rest).length - 1 + Object.keys(deeds ?? {}).length;
}

/**
 * What was written before and is nowhere now — taken back, or outranked by the other device's
 * record — with the writing it answered, so the next slip opens with the words already on it.
 */
export function lostWords(
  before: GrowthRows,
  after: GrowthRows,
): { readonly what: Writing; readonly text: string }[] {
  const out: { what: Writing; text: string }[] = [];
  const note = (what: Writing, was: Memo | undefined, now: Memo | undefined) => {
    if (was && was.text !== now?.text) out.push({ what, text: was.text });
  };
  for (const [hero, row] of Object.entries(before.heroes)) {
    const now = after.heroes[hero];
    for (const [path, deed] of Object.entries(row.deeds ?? DEEDS))
      note({ kind: 'deed', hero, path }, deed, now?.deeds?.[path]);
    note({ kind: 'use', hero }, row.used, now?.used);
    note({ kind: 'gift', hero }, row.gift, now?.gift);
  }
  for (const [pair, row] of Object.entries(before.pacts)) {
    const now = after.pacts[pair];
    note({ kind: 'pact', pair }, row.pact, now?.pact);
    note({ kind: 'strain', pair }, row.strain, now?.strain);
    note({ kind: 'keep', pair }, row.kept, now?.kept);
    note({ kind: 'duet', pair }, row.used, now?.used);
  }
  return out;
}

/** The records of some heroes and of the pairs they stand in, without the DM's scenes. */
export function part(rows: GrowthRows, hero: string): GrowthRows {
  const bare = <Row extends HeroRow | PactRow>(row: Row): Row =>
    JSON.parse(
      JSON.stringify(row, (key, value: unknown) => (key === 'page' ? undefined : value)),
    ) as Row;
  const own = rows.heroes[hero];
  return {
    heroes: own ? { [hero]: bare(own) } : {},
    pacts: Object.fromEntries(
      Object.entries(rows.pacts)
        .filter(([key]) => key.split('+').includes(hero))
        .map(([key, row]) => [key, bare(row)]),
    ),
  };
}

/** The records of `mine` that are newer than the other device's. */
export function newer(mine: GrowthRows, theirs: GrowthRows): GrowthRows {
  return {
    heroes: Object.fromEntries(
      Object.entries(mine.heroes).filter(([key, row]) => row.at > (theirs.heroes[key]?.at ?? -1)),
    ),
    pacts: Object.fromEntries(
      Object.entries(mine.pacts).filter(([key, row]) => row.at > (theirs.pacts[key]?.at ?? -1)),
    ),
  };
}

export const isEmpty = (rows: GrowthRows): boolean =>
  Object.keys(rows.heroes).length === 0 && Object.keys(rows.pacts).length === 0;
