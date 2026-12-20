import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { Growth } from '../../apps/table/src/growth/types.ts';
import { pathsIn } from '../../apps/table/src/packs/paths.ts';
import { WEAPONS } from '../../apps/table/src/words.ts';
import { twoMenOneWoman } from '../../apps/table/src/who.ts';
import { buildBook } from './book.ts';
import { BUILDS } from '../../apps/table/src/builds/builds.ts';
import { libraryBooks } from './sources.ts';

/**
 * Every library book makes a pack (offline Stage 1220): assembled without re-encoding a picture,
 * each picture its JSON names has a source in the repository, and the parts the table opens are
 * there — chapters with pages, heroes with sheets, people, places with names, fights with foes.
 * The full build (`pnpm run table:packs`) encodes the same pictures.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const books = await libraryBooks(root);

describe('the library as table packs', () => {
  it('finds all 55 library books, each with a table edition', () => {
    expect(books).toHaveLength(55);
    expect(new Set(books.map((book) => book.id)).size).toBe(55);
  });

  it.each(books.map((book) => [book.id, book] as const))('%s', async (_id, spec) => {
    const { book, pictures } = await buildBook(root, spec, { encode: false });
    const missing = [...pathsIn(book)].filter((path) => !pictures.files.has(path));
    expect(missing).toEqual([]);
    const b = book as unknown as {
      chapters: { pages: unknown[] }[];
      heroes: { sheet: { abilities: unknown }; code?: string }[];
      people: unknown[];
      places: Record<string, { name: string }>;
      encounters: { key: string; foes: Record<string, unknown> }[];
      parties: { size: number; party: string[]; encounters: { foes: Record<string, unknown> }[] }[];
      defaultSize: number;
      cover: unknown;
    };
    expect(b.chapters.length).toBeGreaterThan(0);
    expect(b.chapters.every((chapter) => chapter.pages.length > 0)).toBe(true);
    // A book one player can play (ADR 0115): alone, with the DM's companion, or a table of three —
    // two men and a woman; its first hero is a man, as the owner asked.
    const solo = (book as { solo?: boolean }).solo === true;
    expect(solo).toBe(spec.id === 'ravenford');
    if (solo) {
      expect(b.parties.map((party) => party.size)).toEqual([1, 2, 3]);
      expect(b.defaultSize).toBe(3);
      expect((b.heroes[0] as { gender?: string } | undefined)?.gender).toBe('m');
      // Each scene shows its own place, not one its words happen to mention.
      const written = book as unknown as { chapters: { pages: { place: string }[] }[] };
      expect(written.chapters.map((c) => c.pages.map((p) => p.place))).toEqual([
        [
          'market-square',
          'north-gate-guardroom',
          'abandoned-caravan-site',
          'old-trade-road',
          'golden-stag-common-room',
        ],
        ['orins-workroom', 'guild-hall', 'riverside-docks', 'riverside-docks', 'old-kiln'],
        ['north-gate', 'old-kiln', 'old-kiln', 'riverside-docks'],
      ]);
    }
    expect(b.heroes.length).toBeGreaterThanOrEqual(3);
    expect(b.heroes.every((hero) => typeof hero.sheet.abilities === 'object')).toBe(true);
    // A hero's QR code stays readable on a screen: its text well inside a code's 2,953 bytes.
    expect(
      b.heroes.every((hero) => (hero.code?.length ?? 0) > 0 && (hero.code?.length ?? 0) <= 2000),
    ).toBe(true);
    expect(b.people.length).toBeGreaterThan(0);
    expect(Object.values(b.places).every((place) => place.name.length > 0)).toBe(true);
    expect(b.encounters.every((fight) => Object.keys(fight.foes).length > 0)).toBe(true);
    expect(b.cover).not.toBeNull();
    // The age the campaign is written for, for the shelf (offline Stage 1450).
    expect((book as { audience?: string }).audience).toMatch(/^\d{1,2}\+$/);
    // Two short books roll no death saving throws and say so in their files (playtest 2026-12-09).
    expect((book as { noDeathSaves?: boolean }).noDeathSaves).toBe(
      ['broken-wheel', 'ravenford'].includes(spec.id) ? true : undefined,
    );
    // Every party size the campaign is written for (offline Stage 1300): that many heroes, each
    // with a sheet in the book, the same fights balanced for them, the default among them.
    expect(b.parties.length).toBeGreaterThanOrEqual(2);
    expect(b.parties.map((p) => p.size)).toContain(b.defaultSize);
    for (const party of b.parties) {
      expect(party.party).toHaveLength(party.size);
      expect(
        party.party.every((key) => b.heroes.some((hero) => (hero as { key?: string }).key === key)),
      ).toBe(true);
      expect(party.encounters).toHaveLength(b.encounters.length);
      expect(party.encounters.every((fight) => Object.keys(fight.foes).length > 0)).toBe(true);
    }
    // Every hero's gender is written beside the editions, and the three a book offers first are
    // two men and a woman (offline Stage 1630).
    const listed = (
      book as unknown as {
        heroes: { key: string; gender?: 'm' | 'f'; sheet: { classes: { classId: string }[] } }[];
      }
    ).heroes.map((hero) => ({
      key: hero.key,
      gender: hero.gender,
      trade: hero.sheet.classes[0]?.classId ?? '',
    }));
    expect(listed.filter((hero) => hero.gender !== 'm' && hero.gender !== 'f')).toEqual([]);
    // Every hero has two paths of their own, every two heroes a word to give (ADR 0114); what is
    // inside them the builder has read already (`growth.ts`).
    const growth = (book as { growth?: Growth | null }).growth;
    expect(Object.keys(growth?.heroes ?? {}).toSorted()).toEqual(
      listed.map((hero) => hero.key).toSorted(),
    );
    expect(Object.keys(growth?.pacts ?? {})).toHaveLength(
      (listed.length * (listed.length - 1)) / 2,
    );
    // Every fight of every party is counted (offline Stage 1640): the book's last one costs more
    // than half the party's hit points over five rounds, the others a third over three or four.
    const fights = b.parties.flatMap((party) =>
      (
        party.encounters as unknown as {
          gauge?: { kind: string; rounds: number; loss: number; heroes: number };
        }[]
      ).map((fight) => ({ ...fight.gauge, size: party.size })),
    );
    for (const fight of fights) {
      expect(fight.heroes).toBe(fight.size);
      if (fight.kind === 'final') {
        expect(fight.loss).toBeGreaterThanOrEqual(50);
        expect(fight.loss).toBeLessThanOrEqual(62);
        expect(fight.rounds).toBeGreaterThanOrEqual(4.7);
      } else {
        expect(fight.loss).toBeGreaterThanOrEqual(27);
        expect(fight.loss).toBeLessThanOrEqual(37);
        expect(fight.rounds).toBeGreaterThanOrEqual(3.2);
      }
    }
    expect(fights.filter((fight) => fight.kind === 'final')).toHaveLength(b.parties.length);
    // Every evening has its level (offline Stage 1650): from the book's own, never falling, a
    // level at most at a time, the final above the first in a book of three evenings or more.
    const levels = (book as unknown as { chapters: { level?: number }[] }).chapters.map(
      (chapter) => chapter.level ?? 0,
    );
    expect(levels[0]).toBe(3);
    expect(
      levels.every((level, i) => i === 0 || [0, 1].includes(level - (levels[i - 1] ?? 0))),
    ).toBe(true);
    // A book of fewer than three evenings (a one-evening adventure) is played at the level it
    // begins at; a longer one rises to the fifth.
    if (levels.length >= 3) expect(levels[levels.length - 1]).toBeGreaterThanOrEqual(5);
    // Every hero has a build of its own class (offline Stage 1631): armour worn, each weapon
    // known to the card and pictured, and no two heroes of one class alike while builds remain.
    const built = (
      book as unknown as {
        heroes: {
          key: string;
          sheet: { classes: { classId: string }[]; armorClass: number; abilities: unknown };
          weapons: { id: string; art: unknown }[];
        }[];
      }
    ).heroes;
    const told = JSON.parse(
      await readFile(`${root}${spec.dir}/assets/table-editions/heroes.json`, 'utf8'),
    ) as { heroes: Record<string, { build?: string }> };
    const seen = new Map<string, string[]>();
    for (const hero of built) {
      const trade = hero.sheet.classes[0]?.classId ?? '';
      const build = told.heroes[hero.key]?.build ?? '';
      expect(BUILDS[build]?.classId, `${hero.key}: ${build}`).toBe(trade);
      expect(hero.weapons.length, hero.key).toBeGreaterThan(0);
      for (const weapon of hero.weapons) {
        expect(WEAPONS[weapon.id], `${hero.key}: ${weapon.id}`).toBeDefined();
        expect(weapon.art, `${hero.key}: ${weapon.id}`).not.toBeNull();
      }
      if (trade === 'fighter') expect(hero.sheet.armorClass, hero.key).toBeGreaterThanOrEqual(15);
      if (trade === 'cleric') expect(hero.sheet.armorClass, hero.key).toBeGreaterThanOrEqual(14);
      seen.set(trade, [...(seen.get(trade) ?? []), build]);
    }
    for (const builds of seen.values())
      expect(new Set(builds).size, builds.join(' ')).toBe(Math.min(3, builds.length));
    const three = b.parties.find((party) => party.size === 3);
    if (three) {
      const trio = twoMenOneWoman(listed, three.party);
      const genders = trio.map((key) => listed.find((hero) => hero.key === key)?.gender).sort();
      expect(genders).toEqual(['f', 'm', 'm']);
    }
    // Each fight of an evening stands on one of its scenes (offline Stage 1510).
    const scenes = book as unknown as {
      chapters: { encounters: string[]; pages: { encounters?: string[] }[] }[];
    };
    for (const chapter of scenes.chapters) {
      const onScenes = chapter.pages.flatMap((page) => page.encounters ?? []);
      expect(onScenes.toSorted()).toEqual(
        chapter.encounters.filter((key) => b.encounters.some((f) => f.key === key)).toSorted(),
      );
    }
  });

  it('puts the starter book’s first fight on the scene at the gate, not at the feast', async () => {
    const spec = books.find((book) => book.id === 'lighthouse');
    if (!spec) throw new Error('no lighthouse');
    const { book } = await buildBook(root, spec, { encode: false });
    const first = (book as unknown as { chapters: { pages: { encounters?: string[] }[] }[] })
      .chapters[0];
    expect(first?.pages.map((page) => page.encounters ?? [])).toEqual([[], [], ['dock-keepers']]);
  });
});
