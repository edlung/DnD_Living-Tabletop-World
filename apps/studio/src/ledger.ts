import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

import { alone, readText, Turns } from './files.ts';

/**
 * The studio's money (ADR 0126 §8): a line for every call before it is sent, at the most it may cost, and
 * a line for what it cost. A call that was never settled counts whole, so a crash can only make
 * the studio thriftier. Past the month's limit nothing is reserved, and nothing is sent.
 * Amounts are whole millionths of a dollar; a month is a calendar month in UTC.
 */
export interface Charge {
  readonly id: string;
  /** What it is for: a job's kind; whose hero, by which code. */
  readonly what: string;
  readonly hero: string;
  readonly code: string;
  readonly micros: number;
}
type Line =
  | ({ readonly at: number; readonly kind: 'reserve' } & Charge)
  | {
      readonly at: number;
      readonly kind: 'settle';
      readonly id: string;
      /** Null: the provider said no price, and the reservation stays. */
      readonly micros: number | null;
      readonly outcome: string;
    }
  | { readonly at: number; readonly kind: 'note'; readonly micros: number; readonly what: string };

export const MICROS = 1_000_000;
const monthOf = (at: number): string => new Date(at).toISOString().slice(0, 7);
const whole = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0;

function readLine(text: string, n: number): Line {
  const broken = () => new Error(`ledger: line ${String(n)} cannot be read`);
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw broken();
  }
  const { at, kind, micros } = value;
  if (!whole(at) || !(whole(micros) || (kind === 'settle' && micros === null))) throw broken();
  if (kind !== 'reserve' && kind !== 'settle' && kind !== 'note') throw broken();
  return value as unknown as Line;
}

export class Ledger {
  readonly #path: string;
  readonly #limit: number;
  readonly #now: () => number;
  readonly #turns = new Turns();

  constructor(path: string, limitMicros: number, now: () => number = Date.now) {
    this.#path = path;
    this.#limit = limitMicros;
    this.#now = now;
  }

  get limit(): number {
    return this.#limit;
  }

  /** The file is the truth: read anew, so that the command line and the server never disagree. */
  async #lines(): Promise<Line[]> {
    const text = (await readText(this.#path)) ?? '';
    // A line cut short by a crash is the last one; anywhere else a broken line stops the studio.
    const rows = text.split('\n');
    const tail = rows.pop() ?? '';
    const lines = rows.filter(Boolean).map((row, i) => readLine(row, i + 1));
    if (tail.trim()) throw new Error('ledger: the last line was cut short; mend it by hand');
    return lines;
  }

  /** One change of the file at a time, the owner's command line among them. */
  #turn<T>(work: () => Promise<T>): Promise<T> {
    return this.#turns.take('ledger', async () => {
      await mkdir(dirname(this.#path), { recursive: true });
      return alone(this.#path, work);
    });
  }

  async #add(line: Line): Promise<void> {
    await appendFile(this.#path, `${JSON.stringify(line)}\n`, 'utf8');
  }

  /** What a month has cost: settled calls at their price, the others at their reservation. */
  async spent(at: number = this.#now()): Promise<number> {
    return this.#sum(await this.#lines(), monthOf(at));
  }

  #sum(lines: readonly Line[], month: string): number {
    const open = new Map<string, number>();
    let sum = 0;
    for (const line of lines) {
      if (line.kind === 'reserve') {
        if (monthOf(line.at) === month) open.set(line.id, line.micros);
      } else if (line.kind === 'settle') {
        // A call belongs to the month it was sent in.
        if (open.has(line.id) && line.micros !== null) open.set(line.id, line.micros);
      } else if (monthOf(line.at) === month) sum += line.micros;
    }
    for (const micros of open.values()) sum += micros;
    return sum;
  }

  /** Holds the money for a call; false when the month has none left for it. */
  reserve(charge: Charge): Promise<boolean> {
    return this.#turn(async () => {
      const at = this.#now();
      const spent = this.#sum(await this.#lines(), monthOf(at));
      if (spent + charge.micros > this.#limit) return false;
      await this.#add({ at, kind: 'reserve', ...charge });
      return true;
    });
  }

  settle(id: string, micros: number | null, outcome: string): Promise<void> {
    return this.#turn(() => this.#add({ at: this.#now(), kind: 'settle', id, micros, outcome }));
  }

  /** Money spent elsewhere that counts into the month: the trial heroes of the development. */
  note(micros: number, what: string): Promise<void> {
    return this.#turn(() => this.#add({ at: this.#now(), kind: 'note', micros, what }));
  }

  /** The month by what the money went for, for the owner. */
  async report(
    at: number = this.#now(),
  ): Promise<ReadonlyMap<string, { n: number; micros: number }>> {
    const month = monthOf(at);
    const rows = new Map<string, { n: number; micros: number }>();
    const lines = await this.#lines();
    const prices = new Map(
      lines.flatMap((x) => (x.kind === 'settle' && x.micros !== null ? [[x.id, x.micros]] : [])),
    );
    for (const line of lines) {
      if (line.kind === 'settle' || monthOf(line.at) !== month) continue;
      const row = rows.get(line.what) ?? { n: 0, micros: 0 };
      row.n += 1;
      row.micros += line.kind === 'reserve' ? (prices.get(line.id) ?? line.micros) : line.micros;
      rows.set(line.what, row);
    }
    return rows;
  }
}
