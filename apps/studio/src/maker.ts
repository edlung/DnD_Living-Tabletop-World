import { randomUUID } from 'node:crypto';

import type { Book, Books } from './book.ts';
import type { Codes } from './codes.ts';
import type { ImageAsk, Painter } from './images.ts';
import { IMAGE_MODELS } from './images.ts';
import type { Ledger } from './ledger.ts';
import { figureOf, portraitOf } from './pictures.ts';
import { figureAsk, framed, pathsAsk, portraitAsk, storyAsk } from './prompts.ts';
import { readPaths, readStory } from './rules.ts';
import { hashOf } from './secrets.ts';
import type { HeroStore } from './store.ts';
import { tiesOf } from './book.ts';
import { TRIES, type HeroRecord, type JobKind, type JobState } from './types.ts';
import type { WriteAsk, Writer } from './writer.ts';

/**
 * Makes one thing for one hero at a time (ADR 0126): the money is held, the hero is counted against its
 * code, the provider is asked, the price is written down, the thing is kept. What the hero already has
 * stays when a new try fails. A try that cost nothing is given back.
 */
export interface MakerDeps {
  readonly store: HeroStore;
  readonly codes: Codes;
  readonly ledger: Ledger;
  readonly books: Books;
  readonly paint: Painter;
  readonly imageModel: string;
  readonly writer: Writer;
  /** Kinds, ids, prices and broken rules; never a word of a player or of a book. */
  readonly log: (line: Readonly<Record<string, unknown>>) => void;
}
type Done = (hero: HeroRecord) => HeroRecord;
interface Result {
  readonly state: Exclude<JobState, 'busy'>;
  readonly keep?: Done;
  /** Nothing was spent on it: the try does not count. */
  readonly free?: boolean;
}
const FAILED: Result = { state: 'failed' };
/** Calls under way at once, and waiting for their turn. */
const AT_ONCE = 3;
const MOST_WAITING = 24;

/** Whether money was held for the run: once a provider was asked, a try is a try. */
interface Purse {
  spent: boolean;
}

/** What a thing is made of. Another portrait has another figure; another story, other paths. */
export function sourceOf(hero: HeroRecord, kind: JobKind): string {
  const { who, story, chosen } = hero;
  switch (kind) {
    case 'figure':
      return hashOf(JSON.stringify([chosen, who?.gender, who?.trade, who?.look]));
    case 'paths':
      return hashOf(JSON.stringify([who?.name, who?.gender, who?.trade, story]));
    default:
      return '';
  }
}

export class Maker {
  readonly #deps: MakerDeps;
  #running = 0;
  readonly #waiting: (() => void)[] = [];
  /** What is being made by this very process. The file may say `busy` of a job whose end it never heard. */
  readonly #live = new Set<string>();
  constructor(deps: MakerDeps) {
    this.#deps = deps;
  }

  busy = (id: string, kind: JobKind): boolean => this.#live.has(`${id}:${kind}`);

  /** The hero as it stands: a job nobody works at any more has failed, whatever the file says. */
  seen(hero: HeroRecord): HeroRecord {
    const jobs = Object.fromEntries(
      Object.entries(hero.jobs).map(([kind, job]) => [
        kind,
        job.state === 'busy' && !this.busy(hero.id, kind as JobKind)
          ? { ...job, state: 'failed' as const }
          : job,
      ]),
    );
    return { ...hero, jobs };
  }

  /** Begins a job; the hero as it stands then, or null when it may not begin. */
  async begin(id: string, kind: JobKind): Promise<HeroRecord | null> {
    const live = `${id}:${kind}`;
    if (this.#waiting.length >= MOST_WAITING) return null;
    const claim = { mine: false };
    let hero: HeroRecord | null = null;
    try {
      hero = await this.#deps.store.change(id, (was) => {
        if (this.#live.has(live) || was.tries[kind] >= TRIES[kind] || !ready(was, kind))
          return null;
        claim.mine = true;
        this.#live.add(live);
        return withJob(
          { ...was, tries: { ...was.tries, [kind]: was.tries[kind] + 1 } },
          kind,
          'busy',
        );
      });
    } finally {
      if (claim.mine && !hero) this.#live.delete(live);
    }
    if (hero) void this.#turn(() => this.#run(hero, kind)).finally(() => this.#live.delete(live));
    return hero;
  }

  async #run(hero: HeroRecord, kind: JobKind): Promise<void> {
    const purse: Purse = { spent: false };
    const trouble = (error: unknown) => {
      this.#deps.log({ job: kind, hero: hero.id, trouble: (error as Error).name });
    };
    let result: Result;
    try {
      result = await this.#make(hero, kind, purse);
    } catch (error) {
      trouble(error);
      result = { ...FAILED, free: !purse.spent };
    }
    await this.#end(hero, kind, result).catch(trouble);
  }

  async #turn(work: () => Promise<void>): Promise<void> {
    if (this.#running >= AT_ONCE)
      await new Promise<void>((go) => {
        this.#waiting.push(go);
      });
    this.#running += 1;
    try {
      await work();
    } finally {
      this.#running -= 1;
      this.#waiting.shift()?.();
    }
  }

  #end(hero: HeroRecord, kind: JobKind, { state, keep, free }: Result): Promise<HeroRecord | null> {
    return this.#deps.store.change(hero.id, (was) => {
      const tries = free ? { ...was.tries, [kind]: Math.max(0, was.tries[kind] - 1) } : was.tries;
      // The hero went on meanwhile, with another face or another story: this is not theirs any more.
      const theirs = belongs(was, kind) && sourceOf(was, kind) === sourceOf(hero, kind);
      if (keep && !theirs) return withJob({ ...was, tries }, kind, 'failed');
      const next = keep
        ? { ...keep(was), from: { ...was.from, [kind]: sourceOf(was, kind) } }
        : was;
      return withJob({ ...next, tries }, kind, state);
    });
  }

  async #make(hero: HeroRecord, kind: JobKind, purse: Purse): Promise<Result> {
    const book = await this.#deps.books.open(hero.book);
    if (!book || !hero.who) return { ...FAILED, free: true };
    switch (kind) {
      case 'portrait':
        return this.#portrait(hero, book, purse);
      case 'story':
        return this.#story(hero, book, purse);
      case 'figure':
        return this.#figure(hero, book, purse);
      case 'paths':
        return this.#paths(hero, book, purse);
    }
  }

  async #portrait(hero: HeroRecord, book: Book, purse: Purse): Promise<Result> {
    const { store, books } = this.#deps;
    if (!hero.who) return FAILED;
    // The nearest in kind first: a woman's portrait beside women's, so the hand is seen at its likeliest.
    const drawn = book.heroes.flatMap((x) => (x.img ? [x.img.src] : []));
    const samples = await Promise.all(drawn.slice(0, 2).map((src) => books.picture(book.id, src)));
    const got = await this.#paint(
      hero,
      purse,
      'portrait',
      portraitAsk(
        book,
        hero.who,
        samples.filter((x) => x !== null),
      ),
    );
    if (!('bytes' in got)) return got;
    const { whole, small } = await portraitOf(got.bytes);
    const n = (hero.portraits.at(-1) ?? 0) + 1;
    await store.keepPicture(hero.id, `p${String(n)}.webp`, whole);
    await store.keepPicture(hero.id, `p${String(n)}.t.webp`, small);
    return {
      state: 'done',
      keep: (was) => ({ ...was, portraits: [...was.portraits, n], chosen: was.chosen ?? n }),
    };
  }

  async #figure(hero: HeroRecord, book: Book, purse: Purse): Promise<Result> {
    const { store, books } = this.#deps;
    const portrait = await store.picture(hero.id, 'face.webp');
    if (!hero.who || !portrait) return { ...FAILED, free: true };
    const sample = book.heroes.find((x) => x.mini)?.mini?.src;
    const got = await this.#paint(
      hero,
      purse,
      'figure',
      figureAsk(book, hero.who, portrait, sample ? await books.picture(book.id, sample) : null),
    );
    if (!('bytes' in got)) return got;
    const figure = await figureOf(got.bytes);
    if (!figure) return FAILED;
    await store.keepPicture(hero.id, 'mini.webp', figure);
    return { state: 'done', keep: (was) => ({ ...was, figure: true }) };
  }

  /**
   * Holds the money, then counts the hero against the code: a month without money uses up nobody's hero.
   * Answers the charge's id, after which the provider may be asked.
   */
  async #hold(
    hero: HeroRecord,
    purse: Purse,
    what: JobKind,
    micros: number,
  ): Promise<string | Result> {
    const { ledger, codes } = this.#deps;
    const id = randomUUID();
    if (!(await ledger.reserve({ id, what, hero: hero.id, code: hero.code, micros })))
      return { state: 'limit', free: true };
    let counted = false;
    try {
      counted = await codes.count(hero.code, hero.id);
    } finally {
      if (!counted) await ledger.settle(id, 0, 'not sent');
    }
    if (!counted) return { state: 'code', free: true };
    purse.spent = true;
    return id;
  }

  /** One picture under the ledger: its bytes, or how it ended. */
  async #paint(
    hero: HeroRecord,
    purse: Purse,
    kind: JobKind,
    ask: ImageAsk,
  ): Promise<Result | { readonly bytes: Uint8Array }> {
    const { ledger, paint, imageModel, log } = this.#deps;
    const micros = IMAGE_MODELS[imageModel]?.most;
    if (micros === undefined) throw new Error('maker: unknown image model');
    const id = await this.#hold(hero, purse, kind, micros);
    if (typeof id !== 'string') return id;
    const began = Date.now();
    const answer = await paint(ask);
    await ledger.settle(id, answer.micros, answer.kind);
    log({
      job: kind,
      hero: hero.id,
      outcome: answer.kind,
      micros: answer.micros,
      ms: Date.now() - began,
      ...('why' in answer ? { why: answer.why } : {}),
    });
    if (answer.kind === 'image') return { bytes: answer.bytes };
    return { state: answer.kind, free: answer.micros === 0 };
  }

  async #story(hero: HeroRecord, book: Book, purse: Purse): Promise<Result> {
    if (!hero.who) return FAILED;
    const got = await this.#write(hero, purse, 'story', storyAsk(book, hero.who, hero.story));
    if (!('value' in got)) return got;
    const { story } = readStory(
      got.value,
      tiesOf(book).map((tie) => tie.key),
    );
    return story ? { state: 'done', keep: (was) => ({ ...was, story }) } : FAILED;
  }

  async #paths(hero: HeroRecord, book: Book, purse: Purse): Promise<Result> {
    if (!hero.who || !hero.story) return { ...FAILED, free: true };
    const got = await this.#write(hero, purse, 'paths', pathsAsk(book, hero.who, hero.story));
    if (!('value' in got)) return got;
    const { draft } = readPaths(got.value, framed(book));
    if (!draft) return FAILED;
    // Another writing has other keys: what was noted down of the first one is not taken for this one's.
    const key = (n: number) => `w${String(hero.tries.paths)}-${String(n)}-${hero.id.slice(0, 8)}`;
    const [first, second] = draft.paths;
    return {
      state: 'done',
      keep: (was) => ({
        ...was,
        woven: {
          ...draft,
          paths: [
            { key: key(1), ...first },
            { key: key(2), ...second },
          ],
        },
      }),
    };
  }

  async #write(
    hero: HeroRecord,
    purse: Purse,
    kind: JobKind,
    ask: WriteAsk,
  ): Promise<Result | { readonly value: unknown }> {
    const { ledger, writer, log } = this.#deps;
    const id = await this.#hold(hero, purse, kind, writer.most(ask));
    if (typeof id !== 'string') return id;
    const began = Date.now();
    const answer = await writer.write(ask);
    await ledger.settle(id, answer.micros, answer.kind);
    log({
      ...{ job: kind, hero: hero.id, outcome: answer.kind, micros: answer.micros },
      ms: Date.now() - began,
      ...('problems' in answer ? { problems: answer.problems.length } : {}),
      ...('why' in answer ? { why: answer.why } : {}),
    });
    if (answer.kind === 'written') return { value: answer.value };
    return { state: answer.kind, free: answer.micros === 0 };
  }
}

const withJob = (hero: HeroRecord, kind: JobKind, state: JobState): HeroRecord => ({
  ...hero,
  jobs: { ...hero.jobs, [kind]: { state, at: Date.now() } },
});

/** Whether what was made may still be laid on the hero, by where the hero stands now. */
const belongs = (hero: HeroRecord, kind: JobKind): boolean =>
  kind === 'portrait' || kind === 'story'
    ? hero.stand === 'making' || hero.stand === 'offered'
    : hero.stand === 'taken' || hero.stand === 'seated';

/** Whether the hero has what the job needs, and stands where it may be done. */
function ready(hero: HeroRecord, kind: JobKind): boolean {
  switch (kind) {
    case 'portrait':
      return hero.stand !== 'seated' && Boolean(hero.who?.name && hero.who.look);
    case 'story':
      return hero.stand !== 'seated' && Boolean(hero.who?.name);
    case 'figure':
      return (
        (hero.stand === 'taken' || (hero.stand === 'seated' && !hero.figure)) &&
        hero.chosen !== null
      );
    case 'paths':
      return hero.stand === 'taken' && hero.story !== null;
  }
}
