import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

import type { BookLike } from '../../apps/table/src/packs/shelf.ts';
import { heroPayload } from '../../apps/table/src/player/hero-code.ts';
import { fightCard, fightWords } from './fight-card.ts';
import { sceneOfFight } from './fight-scene.ts';
import {
  bearsArms,
  gearOf,
  sheetWith,
  type BuildChoice,
} from '../../apps/table/src/builds/builds.ts';
import { OWN_ARMOR, OWN_SHIELD, SPELL_ART, WEAPON_ART } from './kit-art.ts';
import { Pictures, type Picture } from './pictures.ts';
import { balanced, type HeroLike } from '../../apps/table/src/fight/balance.ts';
import { withLevels } from './level-plan.ts';
import { lighthouseChapter } from '../../apps/table/src/packs/lighthouse-choices.ts';
import type { Chapter } from '../../apps/table/src/data.ts';
import { readGrowth } from './growth.ts';
import { scenePlace } from './places.ts';

/**
 * One book of the table, assembled from the repository (carried over from the demo's tool,
 * `docs/design/offline-table/tools/build_data.py`): the DM book (`fixtures/campaign-library/<id>/
 * book.json`), the table edition (heroes, creatures, fights, the world map's pins), the picture
 * manifests, the book materials and the controls painted for the book. Every word is the
 * campaign's own; nothing is written here.
 */
export interface BookSource {
  readonly id: string;
  /** The campaign's folder under the repository. */
  readonly dir: string;
  /** Its default table edition, relative to `dir`. */
  readonly edition: string;
  /** Every party size the campaign is written for, with its edition (offline Stage 1300). */
  readonly parties?: readonly { readonly size: number; readonly edition: string }[];
}

/* The repository's JSON read as it is: these records are datasets, checked by their own audits. */
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment,
   @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call,
   @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return */
type J = any;

const load = async (path: string): Promise<J> => JSON.parse(await readFile(path, 'utf8'));
const loadOr = async (path: string, fallback: J): Promise<J> => {
  try {
    return await load(path);
  } catch {
    return fallback;
  }
};

const keysOf = (list: readonly { readonly key: string }[]): string[] => list.map((x) => x.key);

const MATERIALS = [
  'cover',
  'paper',
  'tray',
  'ribbon',
  'part-story',
  'part-world',
  'part-heroes',
  'part-hero',
  'part-scene',
  'part-journal',
  'part-rules',
  'part-table',
];
const DICE = [4, 6, 8, 10, 12, 20, 100];
const SKILL_ICONS = [
  ...['str', 'dex', 'con', 'int', 'wis', 'cha'],
  ...['acrobatics', 'animal-handling', 'arcana', 'athletics', 'deception', 'history', 'insight'],
  ...['intimidation', 'investigation', 'medicine', 'nature', 'perception', 'performance'],
  ...['persuasion', 'religion', 'sleight-of-hand', 'stealth', 'survival'],
];

export interface Built {
  readonly book: BookLike & Readonly<Record<string, unknown>>;
  readonly pictures: Pictures;
}

export async function buildBook(
  root: string,
  spec: BookSource,
  options: { readonly encode: boolean } = { encode: true },
): Promise<Built> {
  const id = spec.id;
  const base = join(root, spec.dir);
  const kit = join(root, 'campaigns/interface/kit');
  const book = await load(join(root, `fixtures/campaign-library/${id}/book.json`));
  const shelfCard = await loadOr(join(root, `fixtures/campaign-library/${id}/library.json`), {});
  const edition = await load(join(base, spec.edition));
  // Every party size the campaign is written for (offline Stage 1300); the default one first.
  const sizes = spec.parties ?? [{ size: edition.party.length as number, edition: spec.edition }];
  const editions: { size: number; edition: J }[] = [];
  for (const party of sizes)
    editions.push({
      size: party.size,
      edition: party.edition === spec.edition ? edition : await load(join(base, party.edition)),
    });
  const defaultSize = sizes.find((p) => p.edition === spec.edition)?.size ?? edition.party.length;
  const themes: J[] = await load(join(root, 'campaigns/interface/themes.json'));
  const theme = themes.find((t) => t.id === id) ?? {};
  // Older books keep their pictures in `assets/manifest.json` + `assets/runtime/`; the 2026
  // collections in `illustrations/` (the opening plate, portrait cards) and `assets/table/`
  // (cut-out places, people and foes). Either may be absent.
  const manifest: J[] = (await loadOr(join(base, 'assets/manifest.json'), { assets: [] })).assets;
  const tableArt: J[] = (await loadOr(join(base, 'assets/table/manifest.json'), { pictures: [] }))
    .pictures;
  const opening = await loadOr(join(base, 'illustrations/manifest.json'), null);
  const battle: J[] = (await load(join(base, 'assets/battle-maps/manifest.json'))).maps;
  const pictures = new Pictures(options);
  const runtime = new Map<string, string>(
    manifest.filter((a) => a.runtimeFile).map((a) => [a.id, join(base, 'assets', a.runtimeFile)]),
  );
  // The default edition's entities, then whatever the other sizes add (more heroes, more foes).
  const entities = new Map<string, J>(edition.entities.map((e: J) => [e.key, e]));
  for (const { edition: other } of editions)
    for (const e of other.entities as J[]) if (!entities.has(e.key)) entities.set(e.key, e);
  const add = (key: string, source: string | undefined, kind: Parameters<Pictures['add']>[2]) =>
    source ? pictures.add(key, source, kind) : Promise.resolve(null);

  const materials: Record<string, string> = {};
  for (const name of MATERIALS) {
    const entry = await add(
      `m-${name}`,
      join(root, 'campaigns/interface/book-materials', id, `${name}.webp`),
      'material',
    );
    if (entry) materials[name] = entry.src;
  }
  const ornament = await add(
    'm-ornament',
    join(root, `campaigns/interface/table-materials/${id}.webp`),
    'material',
  );
  if (ornament) materials['ornament'] = ornament.src;

  const ui: Record<string, string> = {};
  const painted = join(root, 'campaigns/interface/table-ui', id);
  for (const name of [
    ...DICE.map((d) => `dice-d${String(d)}`),
    ...SKILL_ICONS.map((s) => `skill-${s}`),
  ]) {
    const path = await pictures.ui(name, join(painted, `${name}.webp`));
    if (path) ui[name] = path;
  }

  const openingFile = opening?.file
    ? join(base, 'illustrations', opening.file as string)
    : undefined;
  const cover =
    (await add('cover', runtime.get('cover'), 'scene')) ??
    (await add('cover', openingFile, 'scene'));
  const tableFile = (kind: string, key: string): string | undefined => {
    const found = tableArt.find(
      (p) => p.kind === kind && (p.key === key || (p.subjects ?? []).includes(key)),
    );
    return found ? join(base, 'assets/table', found.file) : undefined;
  };
  const battleOf = (location: string): string | undefined => {
    const found = battle.find((m) => m.location === location);
    return found ? join(base, 'assets/battle-maps', found.file) : undefined;
  };
  /** A place's picture: its own, the opening plate set there, its painted view, its battle map, its cut-out. */
  const placePicture = async (key: string) =>
    (await add(key, runtime.get(key), 'scene')) ??
    (opening?.location === key ? await add(`opening-${key}`, openingFile, 'scene') : null) ??
    (await add(`place-${key}`, join(base, 'assets/places', `${key}.webp`), 'scene')) ??
    (await add(`place-${key}`, battleOf(key), 'scene')) ??
    (await add(`place-${key}`, tableFile('place', key), 'scene'));
  /** A person's portrait: their own picture, their painted portrait, or their small portrait card. */
  const portrait = async (key: string) =>
    (await add(key, runtime.get(key), 'portrait')) ??
    (await add(key, join(base, 'assets/portraits', `${key}.webp`), 'portrait')) ??
    (await add(key, join(base, 'illustrations/cards', `${key}.webp`), 'portrait'));

  const places: Record<string, J> = {};
  for (const [key, e] of entities) {
    if (e.kind !== 'location' || key === 'world-map') continue;
    places[key] = {
      key,
      name: e.name,
      description: e.description,
      img: await placePicture(key),
    };
  }
  const pins = edition.maps?.[0]?.pins ?? [];
  const world = await add('world-map', join(base, 'assets/world-map/world-map.webp'), 'map');

  const items: Record<string, J> = {};
  const possessions: J[] = editions.flatMap(({ edition: e }) => e.possessions ?? []);
  const catalogOf = new Map<string, string | undefined>(
    possessions.map((p: J) => [p.item, p.catalog]),
  );
  for (const [key, e] of entities) {
    if (e.kind !== 'item') continue;
    let img: Picture | null = null;
    const catalog = catalogOf.get(key);
    if (runtime.has(key)) img = await add(key, runtime.get(key), 'item');
    else if (catalog) img = await add(`kit-${catalog}`, join(kit, `items/${catalog}.webp`), 'item');
    items[key] = { key, name: e.name, description: e.description, img };
  }

  const mini = (prefix: string, key: string) =>
    add(`mini-${key}`, join(base, `assets/table/${prefix}-${key}.webp`), 'token');

  const people: J[] = [];
  for (const person of book.people) {
    const entity = entities.get(person.key) ?? {};
    people.push({
      ...person,
      description: entity.description ?? '',
      img: await portrait(person.key),
      mini: await mini('npcs', person.key),
    });
  }

  // Beside the editions: what the table knows of a hero that no edition says (offline Stage 1630).
  const told: Record<string, ({ gender?: string } & Partial<BuildChoice>) | undefined> = (
    await loadOr(join(base, 'assets/table-editions/heroes.json'), { heroes: {} })
  ).heroes;
  /**
   * A hero's things with the build's armour and shield among them (offline Stage 1631): said on
   * the hero's own jacket or shield where the book gives one, added as a thing where it does not.
   */
  const withGear = async (own: J[], key: string, choice: BuildChoice | undefined): Promise<J[]> => {
    const things = [...own];
    const added: J[] = [];
    const worn = gearOf(choice, true);
    for (const thing of gearOf(choice, plain)) {
      const mine = things.findIndex(
        (item) =>
          (thing.key === 'gear-shield' ? OWN_SHIELD : OWN_ARMOR).test(String(item.name)) &&
          !String(item.description ?? '').includes('КД'),
      );
      const says = worn.find((w) => w.key === thing.key)?.description ?? thing.description;
      if (mine >= 0) {
        const item = things[mine];
        things[mine] = {
          ...item,
          // Many a thing is described by its own name only.
          description: [item.description === item.name ? '' : item.description, says]
            .filter(Boolean)
            .join(' '),
        };
      } else
        added.push({
          key: `${key}-${thing.key}`,
          name: thing.name,
          description: thing.description,
          img: await add(
            `kit-${thing.art.replace('/', '-')}`,
            join(kit, `${thing.art}.webp`),
            'item',
          ),
        });
    }
    return [...added, ...things];
  };
  const heroes: J[] = [];
  const partyKeys = [
    ...new Set<string>([edition.party, ...editions.map((e) => e.edition.party)].flat()),
  ];
  // A book whose heroes carry no arms wears its protection under a plain name (offline Stage 1631).
  const plain = !bearsArms(partyKeys.map((key) => String(entities.get(key)?.description ?? '')));
  // A book none of whose heroes casts a spell is a world without magic: a class that casts gets
  // no spells there (offline Stage 1634).
  const magic = partyKeys.some((key) =>
    ((entities.get(key)?.sheet?.spellcasting ?? []) as J[]).some((block) => block.spells?.length),
  );
  for (const key of partyKeys) {
    const e = entities.get(key);
    // The hero's build laid over the edition's sheet: armour, weapons, abilities, skills.
    const entry = told[key];
    const choice: BuildChoice | undefined = entry?.build
      ? { ...entry, build: entry.build }
      : undefined;
    const sheet = sheetWith(e.sheet, choice, plain, magic);
    // A hero's things as the first edition with that hero gives them.
    const home =
      editions.find((x) => (x.edition.party as string[]).includes(key))?.edition ?? edition;
    const held: string[] = (home.possessions ?? [])
      .filter((p: J) => p.holder === key)
      .map((p: J) => p.item);
    const weapons: J[] = [];
    for (const w of sheet['weapons'] as string[]) {
      const art = WEAPON_ART[w];
      if (art)
        weapons.push({
          id: w,
          art: await add(`kit-${w}`, join(kit, `${art}.webp`), 'item'),
        });
    }
    const spells: J[] = [];
    for (const block of sheet['spellcasting'] as J[]) {
      for (const s of block.spells as string[]) {
        spells.push({
          id: s,
          art: SPELL_ART.has(s)
            ? await add(`kit-${s}`, join(kit, `spells/${s}.webp`), 'item')
            : null,
        });
      }
    }
    heroes.push({
      key,
      name: e.name,
      description: e.description,
      sheet,
      ...(entry?.gender === 'm' || entry?.gender === 'f' ? { gender: entry.gender } : {}),
      img: await portrait(key),
      mini:
        (await mini('heroes', key)) ??
        (await add(`mini-${key}`, runtime.get(`${key}--figure`), 'token')),
      weapons,
      spells,
      items: await withGear(
        held.filter((i) => i in items && !i.endsWith('travel-kit')).map((i) => items[i]),
        key,
        choice,
      ),
    });
  }

  const tokens = manifest.filter((a) => a.kind === 'token').map((a) => a.id as string);
  const fightsOf = async (ed: J): Promise<J[]> => {
    const encounters: J[] = [];
    // Its own painted ground, or that of a fight of the same place laid out square for square alike.
    const alike = (a: J, b: J) =>
      a.location === b.location && JSON.stringify(a.battlefield) === JSON.stringify(b.battlefield);
    const groundOf = (enc: J) =>
      battle.find((m) => m.encounter === enc.key) ??
      battle.find((m) =>
        ed.encounters.some((other: J) => other.key === m.encounter && alike(other, enc)),
      );
    for (const enc of ed.encounters) {
      const bmap = groundOf(enc);
      const foes: Record<string, J> = {};
      for (const c of enc.combatants) {
        if (c.side === 'party') continue;
        const e = (ed.entities as J[]).find((one) => one.key === c.entity);
        // A picture made for this very creature always beats a shared catalogue token.
        let token: Picture | null = null;
        // The most specific one: a catalogue token may list many creatures among its subjects.
        const shown = manifest
          .filter((a) => (a.subjects ?? []).includes(c.entity) && runtime.has(a.id))
          .sort((a, b) => a.subjects.length - b.subjects.length)[0];
        if (shown) token = await add(`token-${shown.id as string}`, runtime.get(shown.id), 'token');
        token ??= await add(`foe-${c.entity as string}`, tableFile('foe', c.entity), 'token');
        token ??= await mini('npcs', c.entity);
        if (!token) {
          // Last resort: the catalogue token of this kind of creature (bandit, infantry...).
          for (const tid of tokens) {
            const tail = tid.replace(/^token-/, '');
            if (tail && (c.entity as string).includes(tail))
              token = await add(tid, runtime.get(tid), 'token');
          }
        }
        foes[c.entity] = {
          key: c.entity,
          name: e.name,
          description: e.description,
          statBlock: e.statBlock,
          token,
        };
      }
      const map = bmap
        ? await add(
            `battle-${enc.key as string}`,
            join(base, 'assets/battle-maps', bmap.file),
            'map',
          )
        : null;
      encounters.push({
        key: enc.key,
        title: enc.title,
        location: enc.location,
        trigger: fightCard(enc.trigger, (await fightWords(base)).get(enc.key)),
        battlefield: enc.battlefield,
        combatants: enc.combatants,
        map: map ? { ...map, grid: bmap.grid } : null,
        foes,
      });
    }
    return encounters;
  };
  const encounters = await fightsOf(edition);
  const parties: J[] = [];
  for (const { size, edition: ed } of editions)
    parties.push({
      size,
      party: ed.party,
      encounters: ed === edition ? encounters : await fightsOf(ed),
    });

  const chapters = book.chapters.map((chapter: J) => {
    const pages: J[] = chapter.pages.map((page: J) => ({
      ...page,
      place: scenePlace(page as Parameters<typeof scenePlace>[0], places, chapter.place),
    }));
    for (const key of chapter.encounters as string[]) {
      const enc = encounters.find((e) => e.key === key);
      if (!enc) continue;
      // The scene the book's own words put the fight in (offline Stage 1510).
      const target = pages[sceneOfFight(pages, enc, chapter.number as number).scene];
      if (target) (target.encounters ??= []).push(key);
    }
    const filled = { ...chapter, pages };
    return id === 'lighthouse' ? lighthouseChapter(filled as Chapter) : filled;
  });
  // The level each evening is played at (offline Stage 1650): the book's own plan, or one made.
  const leveled = withLevels(
    chapters as { level?: number }[],
    Number(heroes[0]?.sheet?.classes?.[0]?.level ?? 3),
  );
  // Each fight counted for the party that plays it, at the level of its evening (offline Stage
  // 1640): the book's last fight harder than the others.
  const evenings = leveled.flatMap((chapter) =>
    ((chapter as J).encounters as string[]).map((key) => ({ key, level: chapter.level ?? 3 })),
  );
  const lastFight = evenings[evenings.length - 1]?.key;
  const counted = (fights: J[], keys: string[]): J[] => {
    const party = keys.map((key) => heroes.find((hero) => hero.key === key)).filter(Boolean);
    return fights.map((fight) => {
      const kind = fight.key === lastFight ? 'final' : 'ordinary';
      const level = evenings.find((e) => e.key === fight.key)?.level ?? 3;
      const stats = Object.fromEntries(
        Object.entries(fight.foes as Record<string, J>).map(([key, foe]) => [key, foe.statBlock]),
      );
      const made = balanced(party as HeroLike[], level, stats, kind);
      return {
        ...fight,
        gauge: made.gauge,
        foes: Object.fromEntries(
          Object.entries(fight.foes as Record<string, J>).map(([key, foe]) => [
            key,
            { ...foe, statBlock: made.foes[key] ?? foe.statBlock },
          ]),
        ),
      };
    });
  };
  for (const party of parties) party.encounters = counted(party.encounters, party.party);
  const defaultFights =
    (parties.find((party) => party.size === defaultSize)?.encounters as J[] | undefined) ??
    counted(encounters, edition.party);

  // Each hero's sheet as the text of a QR code: JSON, raw deflate, base64url.
  // A book that rolls no death saving throws says so in its file (`rules.deathSaves: false`,
  // playtest 2026-12-09): the pack and every hero's code carry it to the card and the DM's book.
  const noDeathSaves = book.rules?.deathSaves === false ? { noDeathSaves: true as const } : {};
  const meta = {
    id,
    title: book.title as string,
    accent: (theme.accent as string | undefined) ?? '#c9a45c',
    lettering: (theme.lettering as string | undefined) ?? 'serif',
    ...noDeathSaves,
  };
  for (const hero of heroes) {
    hero.code = deflateRawSync(JSON.stringify(heroPayload(meta, hero)), { level: 9 }).toString(
      'base64url',
    );
  }

  return {
    pictures,
    book: {
      id,
      title: book.title,
      accent: theme.accent ?? '#c9a45c',
      lettering: theme.lettering ?? 'serif',
      brief: edition.brief,
      genre: (shelfCard.genre as string | undefined) ?? '',
      // The age the campaign is written for («8+»), for the shelf and the title page (Stage 1450).
      audience: (shelfCard.audience as string | undefined) ?? '',
      // Whom the book suits, for a master who chooses (ADR 0128).
      fit: (await load(join(root, 'campaigns/interface/table-fit.json')))[id],
      ...noDeathSaves,
      ...(book.rules?.solo === true ? { solo: true as const } : {}), // ADR 0115
      world: {
        worldName: edition.world?.worldName,
        opening: edition.world?.opening,
        startLocation: edition.world?.startLocation,
      },
      materials,
      ui,
      cover,
      worldMap: world ? { ...world, pins } : null,
      places,
      people,
      heroes,
      growth: await readGrowth(
        base,
        id,
        keysOf(heroes),
        keysOf(leveled.flatMap((c: J) => c.pages as J[])),
      ),
      items,
      encounters: defaultFights,
      parties,
      defaultSize,
      chapters: leveled,
      clues: book.clues,
      handouts: book.handouts,
      routes: book.routes ?? null,
      pocket: book.pocket ?? null,
    },
  };
}
