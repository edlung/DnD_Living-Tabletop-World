import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

import { format, resolveConfig } from 'prettier';

/**
 * Carries the shelf's text of «Маяк Между Ветрами» into the portable edition:
 *
 *   node scripts/table-packs/lighthouse-edition.ts [--check]
 *
 * The shelf's book (`fixtures/campaign-library/lighthouse/book.json`) is the source. The edition keeps what is
 * its own: pictures, the figures of a fight, the numbers of the pages, and the modules written by hand for
 * it (`scene-cues.js`, `echoes.js`, `council-stories.js`, `spotlight.js`). Those tell the same story and are
 * changed with the book. Saved games name a chapter, a clue and a consequence by its place, so the script
 * refuses a book whose keys or number of consequences differ. `--check` writes nothing and fails when the
 * edition is behind the book.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const DATA = 'editions/lighthouse/data/';
const SHELF = 'fixtures/campaign-library/lighthouse/';

type Text = Record<string, string>;
interface Option {
  check: { kind: string; skill: string };
  dc: number;
}
interface Page extends Record<string, unknown> {
  key: string;
  check: { line: string; roll: string; options: Option[] };
}
interface Chapter extends Record<string, unknown> {
  key: string;
  pages: Page[];
  consequences: Text[];
}
interface Person extends Text {
  key: string;
}
export interface Book extends Record<string, unknown> {
  chapters: Chapter[];
  people: Person[];
  clues: Person[];
  handouts: Person[];
}
interface Cast {
  people: Record<string, Text>;
  fights: Record<string, Text>;
}

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`The edition has no ${what}`);
  return value;
}
/** The night's throws: the master names the check, and the lantern of the island its difficulty. */
const LANTERNS = [12, 15, 18];
const BY_LANTERN = new Set(['lighthouse-scene-1', 'lighthouse-scene-3']);
/** Checks that are harder after an earlier choice: the edition's list of throws names both numbers. */
const HARDER: Record<string, { dc: number; skills: string[] }> = {
  'orchard-scene-2': { dc: 15, skills: ['athletics', 'sleight-of-hand'] },
  'library-scene-3': { dc: 15, skills: ['history', 'investigation'] },
  'winter-scene-2': { dc: 15, skills: ['persuasion'] },
};
function dice(page: Page): { check: Page['check']; manualDcs: number[] } {
  if (BY_LANTERN.has(page.key))
    return { check: { ...page.check, options: [] }, manualDcs: LANTERNS };
  const { dc, skills } = HARDER[page.key] ?? { dc: 0, skills: [] };
  const { options } = page.check;
  const harder = options.filter((o) => skills.includes(o.check.skill)).map((o) => ({ ...o, dc }));
  return { check: { ...page.check, options: [...options, ...harder] }, manualDcs: [] };
}

/**
 * What the shelf's words say of the shelf's own client, and of a fourth hero whom the edition for three does
 * not have. A sentence that has left the book stops the script, so that nothing stale stays in this list.
 */
const OWN_WORDS: readonly (readonly [string, string])[] = [
  ['он открывается над любой страницей', 'он лежит во вкладке «За ширмой», в «Листах мастера»'],
  ['на странице «Стол», с кнопкой «Начать бой»', 'ниже, в «Возможной схватке»'],
  [
    'Когда приложение предложит поднять героев до четвёртого уровня, соглашайтесь.',
    'Пора поднять героев до четвёртого уровня: «Стол мастера», «Опыт и уровни».',
  ],
  [', дворец — Мики: остров того', ': остров того'],
  ['; Мика признался в ошибке автору книги', ''],
  [' Мика может ответить, что делает со своими ошибками.', ''],
  [' Честный ответ Мики про ошибки закрывает любой один.', ''],
  ['; Мике автор книги: «Спасибо, что ошиблись вслух»', ''],
];
function ownWords(chapters: Chapter[]): Chapter[] {
  let text = JSON.stringify(
    chapters.map((c) => ({
      ...c,
      steps: withoutMika(c['steps']),
      pages: c.pages.map((p) => ({ ...p, steps: withoutMika(p['steps']) })),
    })),
  );
  for (const [words, own] of OWN_WORDS) {
    if (!text.includes(words)) throw new Error(`The book no longer says: ${words}`);
    text = text.replaceAll(words, own);
  }
  return JSON.parse(text) as Chapter[];
}
const withoutMika = (steps: unknown) =>
  (steps as { when?: string }[]).filter((s) => !s.when?.includes('есть Мика'));

const read = (path: string) => readFile(root + path, 'utf8');
const json = async <T>(path: string) => JSON.parse(await read(path)) as T;

function run(source: string): Record<string, unknown> {
  const window: Record<string, unknown> = { Lighthouse: {} };
  runInNewContext(source, { window, Object });
  return window;
}

const keysOf = (book: Book) => [
  ...book.chapters.map(
    (c) => `${c.key}: ${c.pages.map((p) => p.key).join(' ')}, ${c.consequences.length}`,
  ),
  ...book.people.map((p) => p.key),
  ...book.clues.map((q) => q.key),
  ...book.handouts.map((h) => h.key),
];

/** The edition's book: the shelf's words, the edition's own pictures and dice. */
export function editionBook(shelf: Book, edition: Book, opening: string): Book {
  const was = keysOf(edition);
  const odd = keysOf(shelf).filter((key, i) => key !== was[i]);
  if (odd.length || was.length !== keysOf(shelf).length)
    throw new Error(`Saved games would lose their places: ${odd.join('; ')}`);
  return {
    ...shelf,
    pocket: undefined,
    schemaVersion: edition['schemaVersion'],
    chapters: ownWords(shelf.chapters).map((chapter, i) => {
      const own = need(edition.chapters[i], chapter.key);
      return {
        ...chapter,
        // The shelf reads the book's opening before the first evening; the edition has one place for both.
        readAloud: (i === 0 ? opening + ' ' : '') + String(chapter['readAloud']),
        illustration: own['illustration'],
        pages: chapter.pages.map((page, n) => {
          const { illustration } = need(own.pages[n], page.key);
          return { ...page, ...dice(page), illustration };
        }),
      };
    }),
  };
}

async function files(): Promise<Record<string, string>> {
  const book = await json<Book>(SHELF + 'book.json');
  const { opening } = await json<Text>('campaigns/lighthouse/source/world.json');
  const triggers = await json<Person[]>('campaigns/lighthouse/source/encounters.json');

  const old = await read(DATA + 'dm-book.js');
  const rest = old.slice(old.indexOf(';\nwindow.Lighthouse = '));
  const edition = run(old)['DMBook'] as Book;

  const materials = run(await read(DATA + 'materials.generated.js'))['Lighthouse'] as {
    handouts: Record<string, Text>;
  };
  for (const h of book.handouts) {
    const { key, title = '', text = '', task } = h;
    // The screen writes the title above the text: a sheet that opens with the same line does not say it twice.
    const [first = '', ...rest] = text.split('\n');
    const twice = first.toUpperCase() === title.toUpperCase();
    Object.assign(need(materials.handouts[key.replace('handout-', '')], key), {
      title,
      text: twice ? rest.join('\n') : text,
      task,
    });
  }

  const cast = run(await read(DATA + 'cast.generated.js'))['Lighthouse'] as Cast;
  for (const p of book.people)
    Object.assign(need(cast.people[p.key], p.key), {
      description: p['public'],
      motive: p['want'],
      voice: p['voice'],
      secret: p['secret'],
      reveal: p['reveal'],
    });
  for (const { key, trigger, terrain, scaling } of triggers)
    Object.assign(need(cast.fights[key], key), { trigger, terrain, scaling });

  const pretty = async (value: unknown) => {
    const path = root + DATA + 'cast.generated.js';
    return format(
      `// Сборка scripts/table-packs/lighthouse-edition.ts из книги полки.\nObject.assign(window.Lighthouse, ${JSON.stringify(value, null, 2)});\n`,
      { ...(await resolveConfig(path)), parser: 'babel' },
    );
  };
  return {
    [DATA + 'dm-book.js']:
      `window.DMBook = ${JSON.stringify(editionBook(book, edition, need(opening, 'opening')))}` +
      rest,
    [DATA + 'materials.generated.js']: await pretty(materials),
    [DATA + 'cast.generated.js']: await pretty(cast),
  };
}

/** The files of the edition that are behind the shelf's book. */
export async function behind(write = false): Promise<string[]> {
  const stale: string[] = [];
  for (const [path, text] of Object.entries(await files())) {
    if ((await read(path)) === text) continue;
    stale.push(path);
    if (write) await writeFile(root + path, text);
  }
  return stale;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = await behind(!check);
  process.stdout.write(
    (stale.length ? stale.join('\n') : 'The edition holds the book of the shelf.') + '\n',
  );
  if (check && stale.length) process.exitCode = 1;
}
