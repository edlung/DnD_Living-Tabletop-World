import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { pairKey, type Growth } from '../../apps/table/src/growth/types.ts';

/**
 * A book's paths of its heroes and the words of its pairs (ADR 0114), kept beside the table
 * editions in `growth.json` and read strictly: every hero of the book has two paths, every two of
 * them a word to give, every prompt stands on a scene the book has, and no text is longer than the
 * place the card and the book give it. What the DM alone may read (`beginning`, `threads`, the
 * prompts by scene) goes into the pack with the rest and is drawn on the DM's pages only.
 */
export const GROWTH_FILE = 'assets/table-editions/growth.json';

/** The longest each text may be, in characters. */
export const GROWTH_LIMITS = {
  title: 40,
  deed: 170,
  skill: 40,
  effect: 260,
  gift: 200,
  echo: 200,
  beginning: 420,
  thread: 320,
  ask: 200,
  trial: 200,
  prompt: 260,
} as const;

type Part = Readonly<Record<string, unknown>>;

export class GrowthProblems extends Error {
  readonly problems: readonly string[];

  constructor(book: string, problems: readonly string[]) {
    super(`${book}: ${GROWTH_FILE}\n  ${problems.join('\n  ')}`);
    this.problems = problems;
  }
}

/** What is wrong with a book's file, each by its address; empty when the pack can carry it. */
export function growthProblems(
  value: unknown,
  heroes: readonly string[],
  scenes: readonly string[],
): string[] {
  const problems: string[] = [];
  const part = (x: unknown, at: string): Part => {
    if (typeof x === 'object' && x !== null && !Array.isArray(x)) return x as Part;
    problems.push(`${at}: не объект`);
    return {};
  };
  const only = (x: Part, at: string, fields: readonly string[]): void => {
    for (const key of Object.keys(x))
      if (!fields.includes(key)) problems.push(`${at}.${key}: лишнее поле`);
  };
  const text = (x: unknown, at: string, limit: number): void => {
    if (typeof x !== 'string' || !x.trim()) problems.push(`${at}: нет текста`);
    else if (x !== x.trim()) problems.push(`${at}: пробелы по краям`);
    else if (x.length > limit) problems.push(`${at}: ${x.length} знаков, предел ${limit}`);
  };
  const prompts = (x: unknown, at: string, least: number, most: number): void => {
    const map = part(x, at);
    const keys = Object.keys(map);
    if (keys.length < least || keys.length > most)
      problems.push(`${at}: подсказок ${keys.length}, нужно от ${least} до ${most}`);
    for (const key of keys) {
      if (!scenes.includes(key)) problems.push(`${at}.${key}: такой сцены в книге нет`);
      text(map[key], `${at}.${key}`, GROWTH_LIMITS.prompt);
    }
  };
  /** Where in the book the first of these prompts stands. */
  const first = (x: unknown): number => {
    const keys = typeof x === 'object' && x !== null ? Object.keys(x) : [];
    return Math.min(...keys.map((key) => scenes.indexOf(key)).filter((i) => i >= 0));
  };
  const same = (x: Part, at: string, expected: readonly string[]): void => {
    for (const key of expected) if (!(key in x)) problems.push(`${at}.${key}: нет`);
    for (const key of Object.keys(x))
      if (!expected.includes(key)) problems.push(`${at}.${key}: лишнее`);
  };

  const file = part(value, 'growth');
  only(file, 'growth', ['$comment', 'heroes', 'pacts']);

  const told = part(file['heroes'], 'heroes');
  same(told, 'heroes', heroes);
  for (const key of heroes.filter((hero) => hero in told)) {
    const at = `heroes.${key}`;
    const hero = part(told[key], at);
    only(hero, at, ['beginning', 'paths']);
    text(hero['beginning'], `${at}.beginning`, GROWTH_LIMITS.beginning);
    const paths = Array.isArray(hero['paths']) ? (hero['paths'] as unknown[]) : [];
    if (paths.length !== 2) problems.push(`${at}.paths: путей ${paths.length}, нужно 2`);
    const keys: unknown[] = [];
    paths.forEach((entry, i) => {
      const where = `${at}.paths[${i}]`;
      const path = part(entry, where);
      only(path, where, [
        'key',
        'title',
        'deed',
        'skill',
        'effect',
        'gift',
        'echo',
        'threads',
        'deedAt',
        'skillAt',
      ]);
      if (typeof path['key'] !== 'string' || !/^[a-z][a-z0-9-]{1,39}$/.test(path['key']))
        problems.push(`${where}.key: нужен ключ латиницей`);
      if (keys.includes(path['key'])) problems.push(`${where}.key: повтор`);
      keys.push(path['key']);
      for (const field of ['title', 'deed', 'skill', 'effect', 'gift', 'echo'] as const)
        text(path[field], `${where}.${field}`, GROWTH_LIMITS[field]);
      const threads = Array.isArray(path['threads']) ? (path['threads'] as unknown[]) : [];
      if (threads.length !== 3)
        problems.push(`${where}.threads: продолжений ${threads.length}, нужно 3`);
      threads.forEach((thread, n) => {
        text(thread, `${where}.threads[${n}]`, GROWTH_LIMITS.thread);
      });
      prompts(path['deedAt'], `${where}.deedAt`, 1, 3);
      prompts(path['skillAt'], `${where}.skillAt`, 1, 3);
      // The deed opens the path: its technique is not prompted before the deed can be played.
      const opens = first(path['deedAt']);
      if (Number.isFinite(opens) && first(path['skillAt']) < opens)
        problems.push(`${where}.skillAt: приём подсказан раньше поступка, который его открывает`);
    });
  }

  const pairs = heroes.flatMap((a, i) => heroes.slice(i + 1).map((b) => pairKey(a, b)));
  const words = part(file['pacts'], 'pacts');
  same(words, 'pacts', pairs);
  for (const key of pairs.filter((pair) => pair in words)) {
    const at = `pacts.${key}`;
    const pact = part(words[key], at);
    only(pact, at, ['title', 'ask', 'trial', 'effect', 'mended', 'at']);
    for (const field of ['title', 'ask', 'trial', 'effect'] as const)
      text(pact[field], `${at}.${field}`, GROWTH_LIMITS[field]);
    const mended = part(pact['mended'], `${at}.mended`);
    only(mended, `${at}.mended`, ['title', 'trial', 'effect']);
    for (const field of ['title', 'trial', 'effect'] as const)
      text(mended[field], `${at}.mended.${field}`, GROWTH_LIMITS[field]);
    prompts(pact['at'], `${at}.at`, 1, 3);
  }
  return problems;
}

/** The book's file, checked; null for a book that has none. */
export async function readGrowth(
  folder: string,
  book: string,
  heroes: readonly string[],
  scenes: readonly string[],
): Promise<Growth | null> {
  let source: string;
  try {
    source = await readFile(join(folder, GROWTH_FILE), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
  const value: unknown = JSON.parse(source);
  const problems = growthProblems(value, heroes, scenes);
  if (problems.length) throw new GrowthProblems(book, problems);
  const { heroes: paths, pacts } = value as Growth;
  return { heroes: paths, pacts };
}
