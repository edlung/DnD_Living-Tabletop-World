import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

import { alone, readText, Turns, writeWhole } from './files.ts';
import { cleanCode, hashOf, KEY, newCode, newId, newKey, sameHash } from './secrets.ts';

/**
 * The owner's codes (ADR 0126 §7): who may have heroes made, and how many. A code is kept as a hash; the
 * master enters it once and the device gets a token of its own. A hero is counted when the first
 * thing is made for it, not when it is invited.
 */
export interface Code {
  readonly id: string;
  /** For the owner: whose table it is. */
  readonly name: string;
  readonly hash: string;
  readonly heroes: number;
  readonly used: readonly string[];
  readonly made: number;
  readonly stopped?: true;
  readonly tokens: readonly { readonly hash: string; readonly at: number }[];
}
/** The devices one code opens on: the oldest token goes when a new one comes. */
const MOST_TOKENS = 12;

export class Codes {
  readonly #path: string;
  readonly #turns = new Turns();
  constructor(path: string) {
    this.#path = path;
  }

  async all(): Promise<readonly Code[]> {
    const text = await readText(this.#path);
    return text ? (JSON.parse(text) as Code[]) : [];
  }

  /** The file is read anew under the turn: the command line may have changed it. */
  #change<T>(work: (codes: Code[]) => { next: Code[] | null; answer: T }): Promise<T> {
    return this.#turns.take('codes', async () => {
      await mkdir(dirname(this.#path), { recursive: true });
      return alone(this.#path, async () => {
        const { next, answer } = work([...(await this.all())]);
        if (next) await writeWhole(this.#path, JSON.stringify(next, null, 1));
        return answer;
      });
    });
  }

  /** Makes a code; it is said once and never again. */
  add(name: string, heroes: number, now = Date.now()): Promise<{ code: string; id: string }> {
    const code = newCode();
    const id = newId().slice(0, 8);
    return this.#change((codes) => ({
      next: [
        ...codes,
        { id, name, hash: hashOf(code), heroes, used: [], made: now, tokens: [] } satisfies Code,
      ],
      answer: { code, id },
    }));
  }

  #edit(id: string, change: (code: Code) => Code): Promise<boolean> {
    return this.#change((codes) => {
      const at = codes.findIndex((x) => x.id === id);
      const found = codes[at];
      if (!found) return { next: null, answer: false };
      return { next: codes.with(at, change(found)), answer: true };
    });
  }
  stop = (id: string): Promise<boolean> =>
    this.#edit(id, (code) => ({ ...code, stopped: true, tokens: [] }));
  allow = (id: string, heroes: number): Promise<boolean> =>
    this.#edit(id, (code) => ({ ...code, heroes }));

  /** The master types the code: a token for this device, or null for a code nobody has. */
  async enter(typed: string, now = Date.now()): Promise<{ token: string; code: Code } | null> {
    const code = cleanCode(typed);
    if (!code) return null;
    return this.#change((codes) => {
      const at = codes.findIndex((x) => !x.stopped && sameHash(code, x.hash));
      const found = codes[at];
      if (!found) return { next: null, answer: null };
      const token = newKey();
      const tokens = [...found.tokens, { hash: hashOf(token), at: now }].slice(-MOST_TOKENS);
      const next = { ...found, tokens };
      return { next: codes.with(at, next), answer: { token, code: next } };
    });
  }

  async byToken(token: string): Promise<Code | null> {
    if (!KEY.test(token)) return null;
    const hash = hashOf(token);
    return (
      (await this.all()).find((x) => !x.stopped && x.tokens.some((one) => one.hash === hash)) ??
      null
    );
  }

  /** Counts a hero against its code, once; false when the code has no more or was stopped. */
  count(id: string, hero: string): Promise<boolean> {
    return this.#change((codes) => {
      const at = codes.findIndex((x) => x.id === id);
      const found = codes[at];
      if (!found || found.stopped) return { next: null, answer: false };
      if (found.used.includes(hero)) return { next: null, answer: true };
      if (found.used.length >= found.heroes) return { next: null, answer: false };
      return { next: codes.with(at, { ...found, used: [...found.used, hero] }), answer: true };
    });
  }
}
