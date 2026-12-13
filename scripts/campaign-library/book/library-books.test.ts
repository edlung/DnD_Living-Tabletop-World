import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  bookReferenceProblems,
  campaignBookSchema,
  campaignPackageSchema,
} from '../../../packages/contracts/src/index.ts';

/**
 * The books the library ships, read from `fixtures/campaign-library/` as the server reads them
 * (docs/adr/0074-dm-book.md §2). That each `book.json` is what the source builds now is checked
 * with the packages in `../library.test.ts`.
 */
const LIBRARY = new URL('../../../fixtures/campaign-library/', import.meta.url);
const CAMPAIGNS = new URL('../../../campaigns/', import.meta.url);
const ids = (
  JSON.parse(readFileSync(new URL('index.json', LIBRARY), 'utf8')) as { campaigns: string[] }
).campaigns;
const sourceOf = (id: string) => {
  for (const series of [
    '',
    'collection-2026/',
    'dark-fantasy-2026/',
    'fantasy-2026/',
    'mixed-ages-2026/',
    'noir-2026/',
  ]) {
    const dir = new URL(`${series}${id}/source/`, CAMPAIGNS);
    try {
      return { dir, files: readdirSync(dir) };
    } catch {
      continue;
    }
  }
  throw new Error(`${id}: no source`);
};
function heroNames(dir: URL) {
  const { heroes } = JSON.parse(readFileSync(new URL('cast.json', dir), 'utf8')) as {
    heroes: { name: string }[];
  };
  return heroes.map(({ name }) => name);
}
interface SourceChapter {
  key: string;
  number: number;
  readAloud: string;
  spotlight: string[];
  scenes: { title: string; play: string; check: string; failForward: string; choices: string[] }[];
}
const books = ids.map((id) => ({
  id,
  book: campaignBookSchema.parse(
    JSON.parse(readFileSync(new URL(`${id}/book.json`, LIBRARY), 'utf8')),
  ),
}));

function chapterOf(id: string, key: string) {
  const chapter = books.find((entry) => entry.id === id)?.book.chapters.find((c) => c.key === key);
  if (!chapter) throw new Error(`Missing chapter ${id}/${key}`);
  return chapter;
}

describe('continuity across the DM’s pages', () => {
  it('Rain Check: the loan spans the theatre visit, with a no-item route to Aglaya', () => {
    const deal = chapterOf('rain-check', 's5-who-pays').pages[1];
    const theatre = chapterOf('rain-check', 's6-intermission');
    const office = chapterOf('rain-check', 's7-gate-two').pages[0];
    expect(deal?.choices.some((s) => /Хельг.*снимок на сутки/u.test(s))).toBe(true);
    expect(theatre.guide.some(({ text }) => /снимок у Хельги.*нельзя/u.test(text))).toBe(true);
    const booth = theatre.pages[0];
    expect(booth?.choices.find((s) => s.includes('снимок'))).toMatch(/если.*отряд/u);
    expect(booth?.check.line).toMatch(/Без броска:.*честно.*снимок.*если/u);
    expect(office?.text).toMatch(/Если снимок.*Хельге.*на сутки.*вернул/u);
  });

  it('Last Orbit: the kitchen, file and bedside conversation respect crew and scene choices', () => {
    const kitchen = chapterOf('last-orbit', 'session-number-zero').pages[1];
    const file = chapterOf('last-orbit', 'session-written-ahead').pages[2];
    const trays = chapterOf('last-orbit', 'session-answer-in-person').pages[1];
    expect(kitchen?.choices.find((s) => s.includes('Сора'))).toMatch(/лично.*Агат.*если/u);
    expect(file?.text).toMatch(/Мир здесь по наряду.*Дамир, если/u);
    expect(trays?.text).toMatch(/Если после игры с подносами.*лазарет и Юна.*койке/u);
    expect(trays?.choices.some((s) => s.startsWith('Если Юна услышала Якова'))).toBe(true);
  });

  it('Lighthouse: the pier and the market each leave a conditional invitation for later', () => {
    const market = chapterOf('lighthouse', 'market');
    expect(market.pages[2]?.text).toMatch(/Если на причале.*Финн/u);
    expect(market.guide.some(({ text }) => /Если починки не было/u.test(text))).toBe(true);
    expect(chapterOf('lighthouse', 'homecoming').pages[1]?.text).toMatch(/Если на Базаре.*имя/u);
  });
});

describe('the books of the campaign library', () => {
  it('holds a book for every campaign: 53 books, 434 chapters, 1,323 pages', () => {
    expect(books).toHaveLength(53);
    expect(books.reduce((sum, { book }) => sum + book.chapters.length, 0)).toBe(434);
    expect(
      books.reduce(
        (sum, { book }) => sum + book.chapters.reduce((n, c) => n + c.pages.length, 0),
        0,
      ),
    ).toBe(1323);
    for (const { book } of books) expect(book.awaitingReading).toBeUndefined();
  });

  it.each(books)(
    '$id: every chapter and scene of the source is in the book, word for word',
    ({ id, book }) => {
      const { dir, files } = sourceOf(id);
      const names = new Set(heroNames(dir));
      const chapters = files
        .filter((file) => /^(?:act|sessions)-\d+\.json$/.test(file))
        .flatMap((file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as SourceChapter[])
        .sort((a, b) => a.number - b.number);
      expect(book.chapters.map((c) => c.key)).toEqual(chapters.map((c) => c.key));
      for (const [index, chapter] of chapters.entries()) {
        const told = book.chapters[index];
        expect(told?.readAloud).toBe(chapter.readAloud.trim());
        expect(told?.spotlight).toEqual(chapter.spotlight);
        expect(
          chapter.spotlight.some((prompt) => prompt.trim() !== '' && !names.has(prompt.trim())),
          `${id}, chapter ${chapter.number} needs more than a list of names`,
        ).toBe(true);
        expect(
          told?.pages.map((p) => [p.title, p.text, p.check.line, p.failForward, p.choices]),
        ).toEqual(
          chapter.scenes.map((s) => [
            s.title.trim(),
            s.play.trim(),
            s.check.trim(),
            s.failForward.trim(),
            s.choices.map((c) => c.trim()),
          ]),
        );
        // Layer 1 writes nothing: no written page, no cue, no question of the book's own.
        for (const page of told?.pages ?? []) {
          expect(page.layer).toBe(1);
          expect(page.cues).toBeUndefined();
          expect(page.question).toBeUndefined();
        }
      }
    },
  );

  it('keeps every DM alternative in its intended chapter with a distinct title', () => {
    for (const { id, book } of books) {
      const { dir } = sourceOf(id);
      const source = JSON.parse(readFileSync(new URL('table-guide.json', dir), 'utf8')) as {
        session: number;
        title: string;
        text: string;
      }[];
      const printed = book.chapters.flatMap(({ number, guide }) => {
        const titles = new Set(guide.map(({ title }) => title.trim()));
        expect(titles.size, `${id}, chapter ${number}`).toBe(guide.length);
        for (const { title, text } of guide) expect(text.trim(), `${id}: ${title}`).not.toBe('');
        return guide.map(({ title, text }) => ({ session: number, title, text }));
      });
      // Compare the whole source so a note for a missing chapter cannot vanish silently.
      expect(printed, id).toEqual(source.sort((a, b) => a.session - b.session));
    }
  });

  it('addresses every ready-made hero early and in the epilogue, including optional roles', () => {
    for (const { id, book } of books) {
      const { dir } = sourceOf(id);
      // Match the names used to address players, not a substring of another hero's name.
      const names = heroNames(dir).map((name) => name.split(/[\s,]/u)[0]);
      const sections = { opening: book.chapters.slice(0, 2), epilogue: book.chapters.slice(-1) };
      for (const [section, chapters] of Object.entries(sections)) {
        const words = chapters.flatMap(({ guide }) =>
          guide.flatMap(({ text }) => text.match(/[\p{L}-]+/gu) ?? []),
        );
        expect(words, `${id} ${section}`).toEqual(expect.arrayContaining(names));
      }
    }
  });

  it.each(books)('$id: everything the book names exists in every variant', ({ id, book }) => {
    const packages = readdirSync(new URL(`${id}/packages/`, LIBRARY));
    expect(packages.length).toBeGreaterThan(0);
    for (const file of packages) {
      const pkg = campaignPackageSchema.parse(
        JSON.parse(readFileSync(new URL(`${id}/packages/${file}`, LIBRARY), 'utf8')),
      );
      expect(
        bookReferenceProblems(book, {
          places: new Set(pkg.entities.filter((e) => e.kind === 'location').map((e) => e.key)),
          people: new Set(pkg.entities.map((e) => e.key)),
          clues: new Set(pkg.clues.map((c) => c.key)),
          encounters: new Set(pkg.encounters.map((e) => e.key)),
        }),
        `${id}/${file}`,
      ).toEqual([]);
      const npcs = new Set(pkg.entities.filter((e) => e.kind === 'npc').map((e) => e.key));
      for (const person of book.people) expect(npcs.has(person.key), person.key).toBe(true);
      const heroes = new Set(pkg.party);
      for (const chapter of book.chapters)
        for (const page of chapter.pages)
          for (const link of page.people) expect(heroes.has(link.person), link.person).toBe(false);
    }
  });

  it('ties most prepared encounters to a chapter and lists the rest', () => {
    const tied = books.reduce(
      (sum, { book }) => sum + book.chapters.reduce((n, c) => n + c.encounters.length, 0),
      0,
    );
    const loose = books.reduce((sum, { book }) => sum + book.looseEncounters.length, 0);
    expect(tied + loose).toBe(175);
    expect(loose).toBeLessThanOrEqual(12);
  });

  it('reads the check of most pages and never loses its line', () => {
    const pages = books.flatMap(({ book }) => book.chapters.flatMap((c) => c.pages));
    const by = (roll: string) => pages.filter((p) => p.check.roll === roll).length;
    expect(by('asked')).toBeGreaterThan(1100);
    expect(by('asked') + by('none') + by('unread')).toBe(1323);
    for (const page of pages) {
      expect(page.check.line.length).toBeGreaterThan(0);
      if (page.check.roll !== 'asked') expect(page.check.options).toEqual([]);
    }
  });
});
