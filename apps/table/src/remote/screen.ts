import { TOLD_CHARS, TOLD_LINES } from '../dm/told.ts';
import { isCondition, type Condition } from '../fight/conditions.ts';
import { cleanName } from '../hero-names.ts';
import { readToldOwn } from '../own-code.ts';
import type {
  CheckCall,
  Company,
  Fighter,
  FightState,
  PublicRoll,
  TvState,
  TvView,
} from '../link.ts';
import { readRollResult } from './message.ts';
import { readStruck, struckOf } from './struck.ts';

/**
 * What the DM's book shows, for a TV on another device (offline Stage 1500, ADR 0092). The book
 * sends the screen's state and the table's rolls over the relay; the far screen reads every field
 * anew — known views, short keys, pictures of this site's books only — and counts a roll's total
 * itself. No number of hit points travels: a figure is whole, hurt or down, which is all the TV
 * ever draws.
 */
export interface RemoteScreen {
  readonly v: 1;
  readonly campaign: string;
  readonly type: 'state' | 'roll';
  readonly body: unknown;
}

/** A figure's hit points as the TV draws them: 2 whole, 1 hurt (half or less), 0 down. */
export function screenFighter(f: Fighter): Fighter {
  const marks = f.hp === null ? null : f.hp <= 0 ? 0 : f.maxHp && f.hp <= f.maxHp / 2 ? 1 : 2;
  return {
    id: f.id,
    name: f.name,
    side: f.side,
    img: f.img,
    x: f.x,
    y: f.y,
    init: f.init,
    hp: marks,
    maxHp: marks === null ? null : 2,
    ac: null,
    ...(f.kind ? { kind: f.kind } : {}),
    ...(f.conditions ? { conditions: f.conditions } : {}),
    ...(f.concentrating ? { concentrating: true } : {}),
  };
}

/** The state as it leaves the DM's device: the fight without its numbers and its log. */
export function forRemote(state: TvState): TvState {
  if (state.view.kind !== 'fight') return state;
  const fight = state.view.fight;
  const struck = struckOf(fight);
  return {
    ...state,
    view: {
      kind: 'fight',
      fight: {
        encounter: fight.encounter,
        round: fight.round,
        turn: fight.turn,
        fighters: fight.fighters.map(screenFighter),
        event: fight.event ?? null,
        ...(struck ? { struck } : {}),
      },
    },
  };
}

const key = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 120;
const whole = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
const record = (x: unknown): Record<string, unknown> | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;
/** A picture of a book shipped with this site, nothing else: no other address, no script. */
const picture = (x: unknown): string | null =>
  typeof x === 'string' &&
  /^packs\/[A-Za-z0-9_-]+\/[A-Za-z0-9_./-]{1,200}$/.test(x) &&
  !x.includes('..')
    ? x
    : null;

function readFighter(value: unknown): Fighter | null {
  const f = record(value);
  if (!f || !key(f['id']) || !key(f['name'])) return null;
  const side = f['side'];
  if (side !== 'party' && side !== 'hostile' && side !== 'neutral') return null;
  if (!whole(f['x'], 0, 200) || !whole(f['y'], 0, 200) || !whole(f['init'], -20, 99)) return null;
  const hp = f['hp'] === null ? null : whole(f['hp'], 0, 2) ? f['hp'] : undefined;
  if (hp === undefined) return null;
  const kind = f['kind'];
  const conditions: Condition[] = [];
  for (const c of Array.isArray(f['conditions'])
    ? (f['conditions'] as unknown[]).slice(0, 20)
    : []) {
    const one = record(c);
    const id = one?.['id'];
    const rounds = one?.['rounds'];
    if (typeof id !== 'string' || !isCondition(id)) continue;
    if (rounds === null || whole(rounds, 0, 1000)) conditions.push({ id, rounds });
  }
  return {
    id: f['id'],
    name: f['name'],
    side,
    img: picture(f['img']),
    x: f['x'],
    y: f['y'],
    init: f['init'],
    hp,
    maxHp: hp === null ? null : 2,
    ac: null,
    ...(kind === 'hero' || kind === 'foe' || kind === 'person' ? { kind } : {}),
    conditions,
    ...(f['concentrating'] === true ? { concentrating: true } : {}),
  };
}

function readFight(value: unknown): FightState | null {
  const f = record(value);
  if (!f || !key(f['encounter']) || !whole(f['round'], 1, 999)) return null;
  const list = Array.isArray(f['fighters']) ? (f['fighters'] as unknown[]) : null;
  if (!list || list.length > 60) return null;
  const fighters = list.map(readFighter);
  if (fighters.some((x) => x === null) || !whole(f['turn'], 0, Math.max(0, list.length - 1)))
    return null;
  const event = typeof f['event'] === 'string' ? f['event'].slice(0, 200) : null;
  const struck = readStruck(f['struck']);
  return {
    encounter: f['encounter'],
    round: f['round'],
    turn: f['turn'],
    fighters: fighters as Fighter[],
    event,
    ...(struck ? { struck } : {}),
  };
}

function readView(value: unknown): TvView | null {
  const v = record(value);
  if (!v) return null;
  switch (v['kind']) {
    case 'cover':
      return { kind: 'cover' };
    case 'black':
      return { kind: 'black' };
    case 'title':
      return whole(v['chapter'], 0, 999) ? { kind: 'title', chapter: v['chapter'] } : null;
    case 'scene':
      if (!key(v['place'])) return null;
      return typeof v['plate'] === 'string' && /^[a-z0-9-]{1,40}$/.test(v['plate'])
        ? { kind: 'scene', place: v['place'], plate: v['plate'] }
        : { kind: 'scene', place: v['place'] };
    case 'portrait':
      return key(v['person']) ? { kind: 'portrait', person: v['person'] } : null;
    case 'item':
      return key(v['item']) ? { kind: 'item', item: v['item'] } : null;
    case 'map':
      return v['here'] === null || key(v['here']) ? { kind: 'map', here: v['here'] } : null;
    case 'handout':
      if (!key(v['handout'])) return null;
      return Number.isInteger(v['page']) && (v['page'] as number) > 0 && (v['page'] as number) < 99
        ? { kind: 'handout', handout: v['handout'], page: v['page'] as number }
        : { kind: 'handout', handout: v['handout'] };
    case 'told': {
      const { mark, title, lines, place } = v;
      if (mark !== 'last' && mark !== 'tonight' && mark !== 'story') return null;
      if (typeof title !== 'string' || !Array.isArray(lines) || lines.length > TOLD_LINES)
        return null;
      if (!(place === null || key(place))) return null;
      const words = (lines as unknown[]).filter((line): line is string => typeof line === 'string');
      if (words.length !== lines.length) return null;
      const heroes = Array.isArray(v['heroes'])
        ? (v['heroes'] as unknown[]).slice(0, 12).filter(key)
        : [];
      return {
        kind: 'told',
        mark,
        title: title.slice(0, TOLD_CHARS),
        lines: words.map((line) => line.slice(0, TOLD_CHARS)),
        place,
        ...(heroes.length ? { heroes } : {}),
      };
    }
    case 'seats': {
      const keys = (x: unknown): string[] =>
        Array.isArray(x) ? (x as unknown[]).slice(0, 12).filter(key) : [];
      return { kind: 'seats', heroes: keys(v['heroes']), ready: keys(v['ready']) };
    }
    case 'fight': {
      const fight = readFight(v['fight']);
      return fight ? { kind: 'fight', fight } : null;
    }
    default:
      return null;
  }
}

/** The screen's state read anew on the far screen: its own book's, a known view, short words. */
export function readScreenState(value: unknown, campaign: string): TvState | null {
  const s = record(value);
  if (!s || s['campaign'] !== campaign || !whole(s['seq'], 0, Number.MAX_SAFE_INTEGER)) return null;
  const view = readView(s['view']);
  if (!view) return null;
  const c = record(s['call']);
  const call: CheckCall | null =
    c && typeof c['title'] === 'string' && typeof c['detail'] === 'string'
      ? { title: c['title'].slice(0, 120), detail: c['detail'].slice(0, 200) }
      : null;
  const company = readCompany(s['company']);
  return {
    ...{ campaign, view, call, seq: s['seq'] },
    ...(company ? { company } : {}),
    ...(s['undone'] === true ? { undone: true } : {}),
    ...(s['fresh'] === true ? { fresh: true } : {}),
  };
}

/** Who sits at the table: keys, short names, heroes in the few words of `own-code.ts`. */
function readCompany(value: unknown): Company | null {
  const c = record(value);
  if (!c || !Array.isArray(c['who'])) return null;
  const names: Record<string, string> = {};
  for (const [hero, name] of Object.entries(record(c['names']) ?? {}).slice(0, 12))
    if (key(hero) && typeof name === 'string' && cleanName(name)) names[hero] = cleanName(name);
  return {
    who: (c['who'] as unknown[]).slice(0, 12).filter(key),
    names,
    own: readToldOwn(c['own']),
  };
}

/** A roll for the table read anew: the dice checked and the total counted here again. */
export function readScreenRoll(value: unknown, campaign: string): PublicRoll | null {
  const r = record(value);
  if (!r || r['campaign'] !== campaign) return null;
  const result = readRollResult(r['result']);
  if (!result) return null;
  const who = typeof r['who'] === 'string' ? r['who'].slice(0, 120) : '';
  const title = typeof r['title'] === 'string' ? r['title'].slice(0, 120) : '';
  return {
    ...{ campaign, result },
    ...(who ? { who } : {}),
    ...(title ? { title } : {}),
    ...(r['told'] === true ? { told: true } : {}),
  };
}
