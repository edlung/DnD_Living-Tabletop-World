import { h, store, type Html } from '../html.ts';

/**
 * «Что было» on the player's phone (2026-12-24: a player asked the sheet for the story so far and it
 * had none). The book tells its phones of an evening in the words the TV shows — nothing the table did
 * not see — when it ends, and once more when the next one begins, for a phone that was not there.
 */
export interface ToldEvening {
  /** When the evening began: two words of one evening are one entry. */
  readonly at: number;
  readonly title: string;
  readonly lines: readonly string[];
  /** The book's last evening. */
  readonly final?: boolean;
}
const LINES = 8;
const CHARS = 200;
const EVENINGS = 60;

const text = (x: unknown, most: number): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= most;

/** The evening in the book's word, read anew; null when it carries none. */
export function readTold(value: unknown): ToldEvening | null {
  if (typeof value !== 'object' || value === null) return null;
  const { at, title, lines, final } = value as Record<string, unknown>;
  if (typeof at !== 'number' || !Number.isFinite(at) || !text(title, CHARS)) return null;
  if (!Array.isArray(lines)) return null;
  const kept = (lines as unknown[]).filter((x): x is string => text(x, CHARS)).slice(0, LINES);
  return { at, title, lines: kept, ...(final === true ? { final: true } : {}) };
}

const keyOf = (campaign: string): string => `annals:${campaign}`;
export const annalsOf = (campaign: string): readonly ToldEvening[] =>
  store.get<ToldEvening[]>(keyOf(campaign), []);

/** Keeps the evening; what was told at its end is fuller than what is told a week later, and stays. */
export function keepTold(campaign: string, told: ToldEvening): void {
  const known = annalsOf(campaign);
  if (!told.lines.length || known.some((x) => x.at === told.at)) return;
  store.set(keyOf(campaign), [...known, told].sort((a, b) => a.at - b.at).slice(-EVENINGS));
}

const day = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export function annalsPanel(campaign: string): Html {
  const all = [...annalsOf(campaign)].reverse();
  return h`<section class="panel hero-annals"><h2>Что было</h2>${
    all.length
      ? all.map(
          (x, i) =>
            h`<details ${i === 0 ? 'open' : ''}><summary>${x.title} <small>${day(x.at)}</small></summary><ul>${x.lines.map((line) => h`<li>${line}</li>`)}</ul></details>`,
        )
      : h`<p class="soft">Когда мастер закончит вечер, здесь останется рассказ о нём.</p>`
  }</section>`;
}

/** The panel drawn again when an evening came while the sheet is open. */
export function paintAnnals(root: ParentNode, campaign: string): void {
  const old = root.querySelector('.hero-annals');
  if (old) old.outerHTML = annalsPanel(campaign).text;
}
