import type { Foe, Hero, Person, Picture, Place, StatBlock } from '../data.ts';
import { asSheet } from '../player/hero-code.ts';
import { LIBRARY_PICTURE } from './paths.ts';
import {
  LONG,
  MOST_GONE,
  MOST_FOES,
  MOST_LINES,
  MOST_NIGHTS,
  MOST_SCENES,
  SHORT,
  STORY_ID,
  type Band,
  type Field,
  type Gone,
  type Line,
  type LineKind,
  type Night,
  type OwnBook,
  type Scene,
  type Trial,
  type War,
} from './types.ts';

/**
 * A story read field by field: it can come from a state file, another master's file or the table
 * under a code. Words are cut to their length, a picture is only one of this site's books, a sheet and a
 * creature's numbers are checked as a hero's code is. Null: this is no story at all.
 */
type Bag = Readonly<Record<string, unknown>>;
const bag = (x: unknown): Bag | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Bag) : null;
const list = (x: unknown, most: number): readonly unknown[] =>
  Array.isArray(x) ? (x as unknown[]).slice(0, most) : [];
const words = (x: unknown, most: number): string => (typeof x === 'string' ? x.slice(0, most) : '');
const whole = (x: unknown, min: number, max: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max ? x : null;
const near = (x: unknown, min: number, max: number, or: number): number => whole(x, min, max) ?? or;
const key = (x: unknown): string | null =>
  typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_#:-]{0,79}$/.test(x) ? x : null;
const some = <T>(all: readonly unknown[], read: (x: unknown) => T | null): T[] =>
  all.flatMap((x) => {
    const got = read(x);
    return got === null ? [] : [got];
  });

const path = (x: unknown): string | null =>
  typeof x === 'string' && LIBRARY_PICTURE.test(x) && !x.includes('..') ? x : null;
export function readPicture(x: unknown): Picture | null {
  const p = bag(x);
  const src = path(p?.['src']);
  if (!p || !src) return null;
  const thumb = path(p['thumb']);
  return { src, ...(thumb ? { thumb } : {}) };
}
const paths = (x: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(bag(x) ?? {})
      .slice(0, 80)
      .flatMap(([name, value]) => {
        const at = path(value);
        return at && /^[a-z0-9-]{1,40}$/.test(name) ? [[name, at]] : [];
      }),
  );

export function readPlace(x: unknown): Place | null {
  const p = bag(x);
  const at = key(p?.['key']);
  return p && at
    ? {
        key: at,
        name: words(p['name'], SHORT),
        description: words(p['description'], LONG),
        img: readPicture(p['img']),
      }
    : null;
}

export function readPerson(x: unknown): Person | null {
  const p = bag(x);
  const at = key(p?.['key']);
  if (!p || !at) return null;
  const said = Object.fromEntries(
    (['look', 'voice', 'want', 'secret'] as const).flatMap((name) => {
      const text = words(p[name], LONG);
      return text ? [[name, text]] : [];
    }),
  );
  return {
    ...{ key: at, name: words(p['name'], SHORT) },
    ...said,
    ...{ img: readPicture(p['img']), mini: readPicture(p['mini']) },
  };
}

const cell = (x: unknown): readonly [number, number] | null => {
  const [a, b] = list(x, 2);
  const [at, down] = [whole(a, 0, 60), whole(b, 0, 60)];
  return at === null || down === null ? null : [at, down];
};
export function readField(x: unknown): Field | null {
  const f = bag(x);
  const map = bag(f?.['map']);
  const picture = readPicture(map);
  const grid = cell(map?.['grid']);
  const ground = bag(f?.['battlefield']);
  if (!f || !picture || !grid?.[0] || !grid[1]) return null;
  const spots = (value: unknown) =>
    some(list(value, 400), (one) => {
      const c = bag(one);
      const [at, down] = [whole(c?.['x'], 0, 60), whole(c?.['y'], 0, 60)];
      return c && at !== null && down !== null
        ? { x: at, y: down, level: words(c['level'], 20) }
        : null;
    });
  return {
    name: words(f['name'], SHORT),
    map: { ...picture, grid },
    battlefield: {
      width: near(ground?.['width'], 1, 60, grid[0]),
      height: near(ground?.['height'], 1, 60, grid[1]),
      difficult: spots(ground?.['difficult']).map(({ x: at, y: down }) => ({ x: at, y: down })),
      cover: spots(ground?.['cover']),
    },
    party: some(list(f['party'], 12), cell),
    foes: some(list(f['foes'], 16), cell),
  };
}

const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
function readBlock(x: unknown): StatBlock | null {
  const s = bag(x);
  const abilities = bag(s?.['abilities']);
  if (!s || !abilities) return null;
  const saves = bag(s['savingThrows']);
  const attacks = some(list(s['attacks'], 8), (one) => {
    const a = bag(one);
    const damage = bag(a?.['damage']);
    if (!a || !damage) return null;
    const feet = Object.fromEntries(
      (['reachFt', 'normalRangeFt', 'longRangeFt'] as const).flatMap((name) => {
        const n = whole(a[name], 0, 2000);
        return n === null ? [] : [[name, n]];
      }),
    );
    return {
      name: words(a['name'], SHORT),
      bonus: near(a['bonus'], -5, 30, 3),
      ...(typeof a['kind'] === 'string' ? { kind: words(a['kind'], 20) } : {}),
      ...feet,
      damage: {
        count: near(damage['count'], 0, 40, 1),
        sides: near(damage['sides'], 1, 20, 6),
        bonus: near(damage['bonus'], -5, 60, 0),
        type: words(damage['type'], 20),
      },
    };
  });
  if (!attacks.length) return null;
  const moves = some(list(s['moves'], 6), (one) => {
    const m = bag(one);
    return m
      ? { id: words(m['id'], 40), name: words(m['name'], SHORT), text: words(m['text'], 600) }
      : null;
  });
  return {
    armorClass: near(s['armorClass'], 1, 40, 12),
    hitPoints: { max: near(bag(s['hitPoints'])?.['max'], 1, 2000, 20) },
    speedFt: near(s['speedFt'], 0, 200, 30),
    abilities: Object.fromEntries(
      ABILITIES.map((a) => [a, near(abilities[a], 1, 40, 10)]),
    ) as StatBlock['abilities'],
    initiativeBonus: near(s['initiativeBonus'], -10, 30, 0),
    ...(saves
      ? {
          savingThrows: Object.fromEntries(ABILITIES.map((a) => [a, near(saves[a], -10, 30, 0)])),
        }
      : {}),
    attacksPerAction: near(s['attacksPerAction'], 1, 8, 1),
    ...(moves.length ? { moves } : {}),
    attacks,
  };
}
export function readFoe(x: unknown): Foe | null {
  const f = bag(x);
  const at = key(f?.['key']);
  const statBlock = readBlock(f?.['statBlock']);
  return f && at && statBlock
    ? {
        ...{ key: at, name: words(f['name'], SHORT), description: words(f['description'], LONG) },
        ...{ statBlock, token: readPicture(f['token']) },
      }
    : null;
}

const STRENGTHS = ['light', 'ordinary', 'hard'] as const;
function readWar(x: unknown): War | null {
  const w = bag(x);
  if (!w) return null;
  const foes = some(list(w['foes'], MOST_FOES), (one): Band | null => {
    const foe = readFoe(one);
    const count = whole(bag(one)?.['count'], 1, MOST_FOES);
    return foe && count ? { ...foe, count } : null;
  });
  return {
    field: readField(w['field']),
    foes,
    strength: STRENGTHS.find((s) => s === w['strength']) ?? 'ordinary',
  };
}

const KINDS: readonly LineKind[] = ['do', 'say', 'roll', 'find', 'letter', 'fight'];
function readTrial(x: unknown): Trial | null {
  const t = bag(x);
  const kind = (['skill', 'ability', 'save'] as const).find((k) => k === t?.['kind']);
  return t && kind && /^[a-z-]{3,30}$/.test(words(t['of'], 30))
    ? { kind, of: words(t['of'], 30), dc: near(t['dc'], 1, 40, 12) }
    : null;
}
function readLine(x: unknown): Line | null {
  const l = bag(x);
  const at = key(l?.['key']);
  const kind = KINDS.find((k) => k === l?.['kind']);
  if (!l || !at || !kind) return null;
  const trial = readTrial(l['trial']);
  const war = readWar(l['war']);
  const person = key(l['person']);
  const [more, other, name] = [
    words(l['more'], LONG),
    words(l['other'], LONG),
    words(l['name'], SHORT),
  ];
  return {
    ...{ key: at, kind, text: words(l['text'], LONG) },
    ...(more ? { more } : {}),
    ...(other ? { other } : {}),
    ...(name ? { name } : {}),
    ...(person ? { person } : {}),
    ...(trial ? { trial } : {}),
    ...(war ? { war } : {}),
  };
}

function readScene(x: unknown): Scene | null {
  const s = bag(x);
  const at = key(s?.['key']);
  return s && at
    ? {
        ...{ key: at, title: words(s['title'], SHORT), place: key(s['place']) ?? '' },
        ...{ aloud: words(s['aloud'], LONG), end: words(s['end'], LONG) },
        lines: some(list(s['lines'], MOST_LINES), readLine),
      }
    : null;
}
function readNight(x: unknown): Night | null {
  const n = bag(x);
  const at = key(n?.['key']);
  return n && at
    ? {
        ...{ key: at, title: words(n['title'], SHORT), place: key(n['place']) ?? '' },
        ...{ aloud: words(n['aloud'], LONG), end: words(n['end'], LONG) },
        ...{ goal: words(n['goal'], LONG), note: words(n['note'], LONG) },
        scenes: some(list(n['scenes'], MOST_SCENES), readScene),
      }
    : null;
}

function readHero(x: unknown): Hero | null {
  const h = bag(x);
  const at = key(h?.['key']);
  const sheet = asSheet(h?.['sheet']);
  if (!h || !at || !sheet) return null;
  const drawn = (value: unknown, most: number) =>
    some(list(value, most), (one) => {
      const w = bag(one);
      const id = words(w?.['id'], 48);
      return w && id ? { id, art: readPicture(w['art']) } : null;
    });
  const code = words(h['code'], 8000);
  const gender = h['gender'] === 'm' || h['gender'] === 'f' ? h['gender'] : null;
  return {
    ...{
      key: at,
      name: words(h['name'], SHORT),
      description: words(h['description'], LONG),
      sheet,
    },
    ...{ img: readPicture(h['img']), mini: readPicture(h['mini']) },
    ...{ weapons: drawn(h['weapons'], 12), spells: drawn(h['spells'], 40) },
    items: some(list(h['items'], 30), (one) => {
      const i = bag(one);
      const id = key(i?.['key']);
      return i && id
        ? {
            ...{ key: id, name: words(i['name'], 120), description: words(i['description'], 1000) },
            img: readPicture(i['img']),
          }
        : null;
    }),
    ...(/^[A-Za-z0-9_-]+$/.test(code) ? { code } : {}),
    ...(gender ? { gender } : {}),
  };
}

const WHAT = ['line', 'scene', 'night', 'person', 'place'] as const;
function readGone(x: unknown): Gone | null {
  const g = bag(x);
  const at = key(g?.['key']);
  const what = WHAT.find((one) => one === g?.['what']);
  if (!g || !at || !what) return null;
  const [scene, night, person, place] = [
    ...([readScene(g['scene']), readNight(g['night'])] as const),
    ...([readPerson(g['person']), readPlace(g['place'])] as const),
  ];
  const lines = some(list(g['lines'], MOST_LINES * 4), (one) => {
    const l = bag(one);
    const line = readLine(l?.['line']);
    const home = key(l?.['in']);
    return l && line && home ? { in: home, after: key(l['after']) ?? '', line } : null;
  });
  const held = some(list(g['held'], 400), key);
  // One that holds nothing cannot be laid back.
  if (!(scene ?? night ?? person ?? place) && !lines.length) return null;
  const [home, after] = [key(g['in']), key(g['after'])];
  return {
    ...{ what, key: at, name: words(g['name'], LONG) },
    ...(home ? { in: home } : {}),
    ...(after === null ? (g['after'] === '' ? { after: '' } : {}) : { after }),
    ...(scene ? { scene } : {}),
    ...(night ? { night } : {}),
    ...(person ? { person } : {}),
    ...(place ? { place } : {}),
    ...(Array.isArray(g['lines']) ? { lines } : {}),
    ...(Array.isArray(g['held']) ? { held } : {}),
  };
}

const BOOK = /^[a-z0-9][a-z0-9-]{0,63}$/;
const COLOUR = /^#[0-9a-fA-F]{3,8}$/;
export function readOwnBook(x: unknown): OwnBook | null {
  const o = bag(x);
  const binding = bag(o?.['binding']);
  const company = bag(o?.['company']);
  if (o?.['v'] !== 1 || !binding || !company) return null;
  const [id, from, whose] = [
    words(o['id'], 80),
    words(binding['book'], 64),
    words(company['book'], 64),
  ];
  if (!STORY_ID.test(id) || !BOOK.test(from) || !BOOK.test(whose)) return null;
  const heroes = some(list(company['heroes'], 12), readHero);
  const nights = some(list(o['nights'], MOST_NIGHTS), readNight);
  const gone = some(list(o['gone'], MOST_GONE), readGone);
  if (!heroes.length || !nights.length) return null;
  const accent = words(binding['accent'], 9);
  return {
    ...{ v: 1, id, title: words(o['title'], SHORT), pitch: words(o['pitch'], LONG) },
    binding: {
      book: from,
      accent: COLOUR.test(accent) ? accent : '#c9a45c',
      lettering: words(binding['lettering'], 32),
      ...{ materials: paths(binding['materials']), ui: paths(binding['ui']) },
      cover: readPicture(binding['cover']),
      ...{ genre: words(binding['genre'], 120), audience: words(binding['audience'], 12) },
    },
    company: { book: whose, heroes, gentle: company['gentle'] === true },
    places: some(list(o['places'], 200), readPlace),
    people: some(list(o['people'], 200), readPerson),
    nights,
    ...(gone.length ? { gone } : {}),
    next: near(o['next'], 1, 1_000_000, 1_000),
    made: near(o['made'], 0, Number.MAX_SAFE_INTEGER, 0),
    changed: near(o['changed'], 0, Number.MAX_SAFE_INTEGER, 0),
  };
}
