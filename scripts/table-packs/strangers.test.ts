import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { GIVEN_WORDS } from '../../apps/table/src/growth/given-words.ts';
import { TALES } from '../../apps/table/src/growth/tales.ts';
import type { Growth } from '../../apps/table/src/growth/types.ts';
import { GROWTH_FILE, GROWTH_LIMITS } from './growth.ts';

/**
 * The stories of heroes no book knows (ADR 0123) keep the library's rules for its own: they fit the
 * places the card and the book give them, name no number and no rule, and take no title a book has.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const paths = TALES.flatMap((tale) => tale.paths);

describe('the strangers’ stories', () => {
  it('fit where they are shown', () => {
    const long: string[] = [];
    const fit = (at: string, text: string, limit: number): void => {
      if (!text.trim() || text !== text.trim() || text.length > limit)
        long.push(`${at}: ${String(text.length)} of ${String(limit)}`);
    };
    for (const tale of TALES) fit(tale.id, tale.beginning, GROWTH_LIMITS.beginning);
    for (const path of paths) {
      for (const part of ['title', 'deed', 'skill', 'effect', 'gift', 'echo'] as const)
        fit(`${path.key}.${part}`, path[part], GROWTH_LIMITS[part]);
      for (const thread of path.threads) fit(`${path.key}.thread`, thread, GROWTH_LIMITS.thread);
      fit(`${path.key}.deed`, path.anywhere.deed, GROWTH_LIMITS.prompt);
      fit(`${path.key}.skill`, path.anywhere.skill, GROWTH_LIMITS.prompt);
    }
    for (const word of GIVEN_WORDS) {
      fit(word.title, word.title, GROWTH_LIMITS.title);
      fit(word.title, word.mended.title, GROWTH_LIMITS.title);
      for (const text of [word.ask, word.trial, word.mended.trial])
        fit(word.title, text, GROWTH_LIMITS.ask);
      for (const text of [word.effect, word.mended.effect])
        fit(word.title, text, GROWTH_LIMITS.effect);
    }
    expect(long).toEqual([]);
  });

  it('speak of what is done at the table, not of numbers', () => {
    const read = [
      ...paths.flatMap((path) => [path.deed, path.effect, path.gift, path.echo]),
      ...GIVEN_WORDS.flatMap((word) => [word.ask, word.trial, word.effect]),
      ...GIVEN_WORDS.flatMap((word) => [word.mended.trial, word.mended.effect]),
    ];
    expect(
      read.filter((text) => /\d|бонус|хит(ы|ов)|преимуществ|уровен|спасброс/i.test(text)),
    ).toEqual([]);
    // What the player reads names nobody; what the master reads calls the hero by name.
    expect(read.filter((text) => text.includes('{'))).toEqual([]);
    for (const tale of TALES) expect(tale.beginning).toContain('{имя}');
  });

  it('take no name the library has given', async () => {
    const titles = [
      ...paths.flatMap((path) => [path.title, path.skill]),
      ...GIVEN_WORDS.flatMap((word) => [word.title, word.mended.title]),
    ];
    expect(new Set(titles).size).toBe(titles.length);
    const folder = join(root, 'campaigns');
    const files = (await readdir(folder, { recursive: true })).filter((path) =>
      path.endsWith(GROWTH_FILE),
    );
    expect(files.length).toBeGreaterThan(50);
    const known = new Set<string>();
    for (const file of files) {
      const book = JSON.parse(await readFile(join(folder, file), 'utf8')) as Growth;
      for (const hero of Object.values(book.heroes))
        for (const path of hero.paths) known.add(path.title).add(path.skill);
      for (const word of Object.values(book.pacts)) known.add(word.title).add(word.mended.title);
    }
    expect(titles.filter((title) => known.has(title))).toEqual([]);
  });
});
