import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Encounter, Hero } from '../../apps/table/src/data.ts';
import { buildBook, type BookSource } from '../table-packs/book.ts';
import { libraryBooks } from '../table-packs/sources.ts';
import {
  byParty,
  mapsBody,
  places,
  players,
  type Evening,
  type FightSource,
  type Party,
} from './fights.ts';
import { figuresGrid, plainGrid } from './grid.ts';
import { playersPage } from './heroes.ts';
import { p, swap, words } from './html.ts';
import { referencePage } from './reference.ts';

/**
 * The studio's last pages (`campaigns/<…>/<book>/*.html`) say in numbers what the pack says: heroes,
 * opponents, battlefields. The texts are carried by `scripts/campaign-text/spread.py`; everything
 * here is worked out from the book the table plays, so no number is written by hand.
 */
interface Built {
  readonly heroes: readonly Hero[];
  readonly parties: readonly Party[];
  readonly chapters: readonly Evening[];
  readonly defaultSize: number;
}
const FAMILY = new Set(['lighthouse', 'moon-pearl', 'acorn-express']);

/**
 * The three family books have pages of their own shape and drawings made by hand: a fight's section
 * takes the words of the game's card, the first squares and the numbers, and keeps its drawing and links.
 */
function familyMaps(page: string, parties: readonly Party[], size: number, book: string): string {
  const usual = parties.find((party) => party.size === size)?.encounters ?? [];
  return usual.reduce((out, fight) => {
    const what = `${book}, ${fight.key}`;
    const section = out
      .split(/(?=<section class="section">)/)
      .find((part) => part.includes(`src="maps/${fight.key}.svg"`));
    const old = section && /^<section class="section">[\s\S]*?<\/section>/.exec(section)?.[0];
    const drawing = old && /<img class="map"[^>]*>/.exec(old)?.[0];
    if (!drawing) throw new Error(`${what}: no such fight on the maps' page`);
    const links = /<div class="actions">[\s\S]*?<\/div>/.exec(old)?.[0] ?? '';
    const body =
      p(fight.trigger) +
      drawing +
      links +
      p(`${places(fight)} Так стоят ${players(size)}.`) +
      `<h3>Противники</h3>${byParty(fight.key, parties)}`;
    return out.replace(
      old,
      () => `<section class="section"><h2>${words(fight.title)}</h2>${body}</section>`,
    );
  }, page);
}

export async function pagesOf(root: string, spec: BookSource): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  const read = (path: string) => readFileSync(join(root, path), 'utf8');
  const source = `${spec.dir}/source/world.json`;
  if (!existsSync(join(root, source))) return files; // two books were written for the shelf alone
  const built = (await buildBook(root, spec, { encode: false })).book as unknown as Built;
  const { heroes, parties, chapters, defaultSize } = built;

  const playersFile = `${spec.dir}/players.html`;
  files.set(playersFile, playersPage(read(playersFile), heroes, spec.id));
  const reference = `campaigns/interface/${spec.id}.html`;
  files.set(reference, referencePage(read(reference), heroes, parties, spec.id));

  const maps = `${spec.dir}/maps.html`;
  if (FAMILY.has(spec.id)) {
    files.set(maps, familyMaps(read(maps), parties, defaultSize, spec.id));
    return files;
  }
  const raw = JSON.parse(read(`${spec.dir}/source/encounters.json`)) as
    readonly FightSource[] | { encounters: readonly FightSource[] };
  const fights = 'encounters' in raw ? raw.encounters : raw;
  const first = fights[0]?.key ?? '';
  const drawings = {
    plain: existsSync(join(root, spec.dir, `maps/${first}.svg`)),
    scrolls: read(`${spec.dir}/../book.css`).includes('.map-scroll'),
  };
  const page = read(maps);
  const nav = /<!-- table-links:start -->[\s\S]*?<!-- table-links:end -->/.exec(page)?.[0] ?? '';
  files.set(
    maps,
    swap(
      page,
      /<main id="main">[\s\S]*<\/main>/,
      `<main id="main">${nav}${mapsBody(fights, chapters, parties, defaultSize, drawings)}</main>`,
      maps,
    ),
  );
  const draw = (file: string, fight: Encounter, by: (e: Encounter) => string) =>
    files.set(`${spec.dir}/maps/${file}.svg`, by(fight));
  for (const { size, encounters } of parties)
    for (const fight of encounters)
      if (!drawings.plain) draw(`${fight.key}-${String(size)}`, fight, figuresGrid);
      else if (size === defaultSize) draw(fight.key, fight, plainGrid);
  return files;
}

export async function studioPages(root: string): Promise<Map<string, string>> {
  const all = new Map<string, string>();
  for (const spec of await libraryBooks(root))
    for (const [file, text] of await pagesOf(root, spec)) all.set(file, text);
  return all;
}
