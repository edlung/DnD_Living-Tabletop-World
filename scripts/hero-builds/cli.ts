import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildBook } from '../table-packs/book.ts';
import {
  BUILDS,
  CLASS,
  callFor,
  chooseBuilds,
  fillFor,
  convert,
  type Build,
} from '../../apps/table/src/builds/builds.ts';
import { libraryBooks } from '../table-packs/sources.ts';

/**
 * Usage: node scripts/hero-builds/cli.ts [--all] [--class <id>]. Names a build for every hero that
 * has none (offline Stage 1631) in `campaigns/<book>/assets/table-editions/heroes.json`, from the
 * hero's class and description; `--all` names them anew for every hero. A build written by hand is
 * kept without `--all`, so the file stays the place to say otherwise.
 *
 * `--class barbarian` (offline Stage 1632 on) gives one hero of each book the new class: one of
 * the class it is taken from, where the book has two and has none of the new class yet.
 * `--share <n>` leaves books for the other classes taken from the same one; `--book <id>` names
 * one book; `--called [--keep a,b]` gives the class where a spare hero's description calls for it,
 * `--fill a,b [--loose n]` where nobody is (see below).
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const all = process.argv.includes('--all');
const taking = process.argv.includes('--class')
  ? (process.argv[process.argv.indexOf('--class') + 1] as Build['classId'] | undefined)
  : undefined;
let taken = 0;
// `--share <n>`: the class takes its hero in a book whose hero's description calls for it, and in
// one book of `n` among the others — the rest stay for the classes taken from the same one.
const share = process.argv.includes('--share')
  ? Number(process.argv[process.argv.indexOf('--share') + 1])
  : 1;
const lot = (text: string): number => {
  let sum = 7;
  for (let i = 0; i < text.length; i += 1) sum = (sum * 31 + text.charCodeAt(i)) % 9973;
  return sum;
};
// `--called` (owner 2026-12-10, «Добавить широко»): the class goes to the spare hero whose
// description calls for it more than for the hero's own class, of whatever class that hero is
// (`callFor`); `--keep a,b` names the classes whose heroes stay as they are.
const byCall = process.argv.includes('--called');
// `--fill a,b [--loose n]`: where nobody is called, a spare hero of the first of those classes the
// book has, whose description calls for its own class by n signs at most (`fillFor`); only in a
// book whose heroes cast spells.
const fill = process.argv.includes('--fill')
  ? (process.argv[process.argv.indexOf('--fill') + 1] ?? '').split(',')
  : null;
const loose = process.argv.includes('--loose')
  ? Number(process.argv[process.argv.indexOf('--loose') + 1])
  : 0;
const keep = process.argv.includes('--keep')
  ? (process.argv[process.argv.indexOf('--keep') + 1] ?? '').split(',')
  : [];
let named = 0;
// `--book <id>`: one book only (and without the lot: the book is named).
const only = process.argv.includes('--book')
  ? process.argv[process.argv.indexOf('--book') + 1]
  : undefined;
for (const spec of await libraryBooks(root)) {
  if (only && spec.id !== only) continue;
  const file = join(root, spec.dir, 'assets/table-editions/heroes.json');
  const told = JSON.parse(await readFile(file, 'utf8')) as {
    schemaVersion: number;
    heroes: Record<
      string,
      { gender?: string; build?: string; shield?: boolean; weapons?: string[] }
    >;
  };
  if (taking) {
    // The book as it is built now: each hero's class is its build's.
    const { book: now } = await buildBook(root, spec, { encode: false });
    const made = now as unknown as {
      heroes: {
        key: string;
        description: string;
        sheet: { classes: { classId: string }[] };
        weapons: { id: string }[];
        spells: unknown[];
      }[];
      parties: { size: number; party: string[] }[];
      audience?: string;
    };
    const listed = made.heroes.map((hero) => ({
      key: hero.key,
      classId: hero.sheet.classes[0]?.classId ?? '',
      description: hero.description,
      // A book without arms keeps the weapons its edition gave, which the entry already holds.
      weapons: told.heroes[hero.key]?.weapons ?? hero.weapons.map((weapon) => weapon.id),
    }));
    if (listed.some((hero) => hero.classId === taking)) continue;
    // A class that is its magic stays out of a book whose heroes cast nothing.
    if (CLASS[taking].magicOnly && !made.heroes.some((hero) => hero.spells.length)) continue;
    const core = [...made.parties].sort((x, y) => x.size - y.size)[0]?.party ?? [];
    if (fill && !made.heroes.some((hero) => hero.spells.length)) continue;
    const change = fill
      ? fillFor(listed, taking, core, fill, loose)
      : byCall
        ? callFor(listed, taking, core, keep)
        : convert(listed, taking, core);
    if (!change) continue;
    const called =
      byCall ||
      Boolean(fill) ||
      (BUILDS[change.choice.build]?.signs ?? []).some((sign) =>
        (listed.find((hero) => hero.key === change.key)?.description ?? '')
          .toLowerCase()
          .includes(sign),
      );
    // The lot is each class's own: two classes taken from one class do not skip the same books.
    if (!called && !only && share > 1 && lot(`${spec.id}:${taking}`) % share !== 0) continue;
    const gender = told.heroes[change.key]?.gender;
    told.heroes[change.key] = {
      ...(gender ? { gender } : {}),
      build: change.choice.build,
      ...(change.choice.shield === undefined ? {} : { shield: change.choice.shield }),
      ...(change.choice.weapons ? { weapons: [...change.choice.weapons] } : {}),
    };
    await writeFile(file, `${JSON.stringify(told, null, 2)}\n`);
    taken += 1;
    continue;
  }
  // The editions' own sheets: read with the builds set aside.
  for (const entry of Object.values(told.heroes)) {
    if (!all && entry.build && BUILDS[entry.build]) continue;
    delete entry.build;
    delete entry.shield;
    delete entry.weapons;
  }
  await writeFile(file, `${JSON.stringify(told, null, 2)}\n`);
  const { book } = await buildBook(root, spec, { encode: false });
  const heroes = (
    book as unknown as {
      heroes: {
        key: string;
        description: string;
        sheet: { classes: { classId: string }[] };
        weapons: { id: string }[];
      }[];
    }
  ).heroes;
  const chosen = chooseBuilds(
    heroes
      .filter((hero) => !told.heroes[hero.key]?.build)
      .map((hero) => ({
        key: hero.key,
        classId: hero.sheet.classes[0]?.classId ?? '',
        description: hero.description,
        weapons: hero.weapons.map((weapon) => weapon.id),
      })),
  );
  for (const [key, choice] of Object.entries(chosen)) {
    told.heroes[key] = {
      ...told.heroes[key],
      build: choice.build,
      ...(choice.shield === undefined ? {} : { shield: choice.shield }),
      ...(choice.weapons ? { weapons: [...choice.weapons] } : {}),
    };
    named += 1;
  }
  await writeFile(file, `${JSON.stringify(told, null, 2)}\n`);
}
console.log(
  taking
    ? `hero-builds: ${String(taken)} heroes took the class ${taking}`
    : `hero-builds: ${String(named)} heroes named a build`,
);
