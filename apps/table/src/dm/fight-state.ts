import { hits, roundsOf } from '../words.ts';
import type { HurtReceipt } from '../remote/status.ts';
import type { Foe, Person } from '../data.ts';
import { CONDITIONS, type Condition, type ConditionId } from '../fight/conditions.ts';
import { distanceFt, concentrationDc, deathState, type DeathSaves } from '../fight/rules.ts';
import type { FightState, Fighter, LogLine } from '../link.ts';

/**
 * A fight's rules at the table (offline Stages 1250 and 1340, ADR 0078), apart from the page so they
 * are tested: who stands where at the start, initiative rolled for everyone (heroes by their own
 * bonus, foes by theirs; a tie goes to the higher bonus, then to the heroes), turns that pass over a
 * fallen foe and count rounds and conditions' rounds, hit points by damage and healing with
 * temporary ones first, conditions and concentration, creatures joining and leaving, a delayed
 * turn, a figure moved on the grid, and the log every change writes. Heroes' hit points come from
 * their players' phones (`heroStatus`), or the DM keeps them when no phone tells them (`keepHeroHp`).
 */
export {
  freshFight,
  withCurrentArt,
  upgradeSaved,
  gridOf,
  rollInitiative,
} from './fight-lineup.ts';

const MAX_LOG = 200;

/** Adds lines to the log; a public one becomes the TV's line. */
export function write(state: FightState, ...lines: Omit<LogLine, 'round'>[]): FightState {
  if (lines.length === 0) return state;
  const log = [...(state.log ?? []), ...lines.map((l) => ({ ...l, round: state.round }))];
  const shown = [...lines].reverse().find((l) => l.public);
  return {
    ...state,
    log: log.slice(-MAX_LOG),
    event: shown ? shown.text : (state.event ?? null),
  };
}

const conditionsOf = (f: Fighter | undefined): readonly Condition[] => f?.conditions ?? [];

/** Out of the fight's turns: a fallen foe, a dead hero. A hero at 0 still rolls death saves. */
export function isOut(f: Fighter | undefined): boolean {
  if (!f) return false;
  if (f.kind === 'hero' || f.side === 'party')
    return f.saves ? deathState(f.saves) === 'dead' : false;
  return f.hp !== null && f.hp <= 0;
}

/** At 0 hit points, whoever it is. */
export const isDown = (f: Fighter | undefined): boolean =>
  f !== undefined && f.hp !== null && f.hp <= 0;

export const attackBlocked = (f: Fighter | undefined): boolean =>
  !f || isDown(f) || !!f.conditions?.some((c) => CONDITIONS[c.id].incapacitated);

/** The book keeps this figure's hit points: a foe's, or a hero's the DM took over. */
export const keptHere = (f: Fighter): boolean =>
  f.hp !== null && (f.kind !== 'hero' || f.byDm === true);

const SILENT = 90_000;

/** A hero whose phone says nothing: never heard, or silent for three of its beats. */
export const phoneSilent = (f: Fighter, now = Date.now()): boolean =>
  f.kind === 'hero' && f.byDm !== true && (f.hp === null || !f.heard || now - f.heard > SILENT);

function update(state: FightState, id: string, change: (f: Fighter) => Fighter): FightState {
  return { ...state, fighters: state.fighters.map((f) => (f.id === id ? change(f) : f)) };
}

/** The conditions of the creature whose turn ends lose a round; those that run out fall away. */
function endTurnOf(state: FightState, index: number): FightState {
  const f = state.fighters[index];
  if (!f || conditionsOf(f).length === 0) return state;
  const kept: Condition[] = [];
  const gone: Condition[] = [];
  for (const c of conditionsOf(f)) {
    if (c.rounds === null) kept.push(c);
    else if (c.rounds > 1) kept.push({ ...c, rounds: c.rounds - 1 });
    else gone.push(c);
  }
  const next = update(state, f.id, (x) => ({ ...x, conditions: kept }));
  return write(
    next,
    ...gone.map((c) => ({ text: `${f.name}: «${CONDITIONS[c.id].name}» прошло`, public: true })),
  );
}

/** The next turn: past those out of the fight, a new round each time the order starts again. */
export function nextTurn(state: FightState): FightState {
  const count = state.fighters.length;
  if (count === 0) return state;
  // What the last one did was told in their turn; what ends with the turn is told now.
  let next = endTurnOf({ ...state, event: null }, state.turn);
  const actor = state.fighters[state.turn];
  if (actor?.walked || actor?.dash)
    next = update(next, actor.id, (f) => ({ ...f, walked: 0, lastMove: 0, dash: false }));
  let turn = next.turn;
  let round = next.round;
  for (let step = 0; step < count; step += 1) {
    turn = (turn + 1) % count;
    if (turn === 0) round += 1;
    if (!isOut(next.fighters[turn])) break;
  }
  next = { ...next, turn, round };
  return round > state.round ? write(next, { text: `Раунд ${String(round)}` }) : next;
}

export interface Damaged {
  readonly state: FightState;
  /** The concentration saving throw's difficulty, when the creature was concentrating. */
  readonly concentration: number | null;
  readonly fell: boolean;
}

/** «Смотритель → Финн: 6 урона»: names stay as they are, whoever they belong to. */
const woundWords = (name: string, dealt: number, by: string | undefined): string =>
  by ? `${by} → ${name}: ${String(dealt)} урона` : `${name} получает ${String(dealt)} урона`;

/**
 * Damage to a creature whose hit points the book keeps: temporary hit points take it first, the
 * rest comes off its hit points, never below 0. Writes the log; a hit on a hero is told to the
 * table (its player marks it on the phone).
 */
export function damage(state: FightState, id: string, amount: number, by?: string): Damaged {
  const f = state.fighters.find((x) => x.id === id);
  const dealt = Math.max(0, Math.round(amount));
  if (!f || dealt === 0) return { state, concentration: null, fell: false };
  const concentration = f.concentrating ? concentrationDc(dealt) : null;
  const byName = state.fighters.find((x) => x.id === by)?.name;
  const from = by ? { by } : {};
  if (f.hp === null || !keptHere(f)) {
    const text = woundWords(f.name, dealt, byName);
    const said = f.kind === 'hero' ? { declared: true } : {};
    const next = write(state, { text, public: true, ...from, to: id, amount: dealt, ...said });
    return { state: next, concentration, fell: false };
  }
  const temp = f.temp ?? 0;
  const fromTemp = Math.min(temp, dealt);
  const hp = Math.max(0, f.hp - (dealt - fromTemp));
  const fell = f.hp > 0 && hp === 0;
  let next = update(state, id, (x) => ({
    ...x,
    hp,
    temp: temp - fromTemp,
    ...(x.byDm ? { manual: true } : {}),
    concentrating: fell ? false : (x.concentrating ?? false),
  }));
  // A hero's hit is the table's to hear, without the numbers, as when a phone keeps them.
  next = write(next, {
    text:
      f.kind === 'hero'
        ? woundWords(f.name, dealt, byName)
        : `${f.name}: −${hits(dealt)} (${String(hp)}/${String(f.maxHp ?? hp)})`,
    ...(f.kind === 'hero' ? { public: true } : {}),
    ...from,
    to: id,
    amount: dealt,
  });
  if (fell) {
    const text = f.kind === 'hero' ? `${f.name} падает без сознания` : `${f.name} падает`;
    next = write(next, { text, public: true, fell: id });
  }
  return { state: next, concentration: fell ? null : concentration, fell };
}

export function heal(state: FightState, id: string, amount: number): FightState {
  const f = state.fighters.find((x) => x.id === id);
  const healed = Math.max(0, Math.round(amount));
  if (!f || healed === 0) return state;
  if (f.hp === null || !keptHere(f))
    return write(state, {
      text: `${f.name} восстанавливает ${hits(healed)}`,
      public: true,
    });
  const hp = Math.min(f.maxHp ?? f.hp + healed, f.hp + healed);
  const next = write(
    update(state, id, (x) => ({
      ...x,
      hp,
      ...(x.byDm ? { manual: true, saves: { ok: 0, fail: 0 } } : {}),
    })),
    { text: `${f.name}: +${hits(healed)} (${String(hp)}/${String(f.maxHp ?? hp)})` },
  );
  return f.kind === 'hero' && f.hp === 0
    ? write(next, { text: `${f.name} снова на ногах`, public: true })
    : next;
}

/** Temporary hit points do not add up: the larger stays. */
export function setTemp(state: FightState, id: string, amount: number): FightState {
  const f = state.fighters.find((x) => x.id === id);
  if (!f || !keptHere(f)) return state;
  const temp = Math.max(f.temp ?? 0, Math.max(0, Math.round(amount)));
  return write(
    update(state, id, (x) => ({ ...x, temp })),
    {
      text: `${f.name}: временные хиты ${String(temp)}`,
    },
  );
}

export function addCondition(
  state: FightState,
  id: string,
  condition: ConditionId,
  rounds: number | null,
): FightState {
  const f = state.fighters.find((x) => x.id === id);
  if (!f) return state;
  const rule = CONDITIONS[condition];
  const others = conditionsOf(f).filter((c) => c.id !== condition);
  const broken = f.concentrating === true && rule.incapacitated === true;
  let next = update(state, id, (x) => ({
    ...x,
    conditions: [...others, { id: condition, rounds }],
    concentrating: broken ? false : (x.concentrating ?? false),
  }));
  const span = rounds === null ? '' : ` (${roundsOf(rounds)})`;
  next = write(next, { text: `${f.name}: ${rule.name.toLowerCase()}${span}`, public: true });
  return broken ? write(next, { text: `${f.name} теряет концентрацию`, public: true }) : next;
}

export function removeCondition(state: FightState, id: string, condition: ConditionId): FightState {
  const f = state.fighters.find((x) => x.id === id);
  if (!f || !conditionsOf(f).some((c) => c.id === condition)) return state;
  const next = update(state, id, (x) => ({
    ...x,
    conditions: conditionsOf(x).filter((c) => c.id !== condition),
  }));
  return write(next, { text: `${f.name}: «${CONDITIONS[condition].name}» снято`, public: true });
}

export function setConcentration(state: FightState, id: string, on: boolean): FightState {
  const f = state.fighters.find((x) => x.id === id);
  if (!f || (f.concentrating ?? false) === on) return state;
  return write(
    update(state, id, (x) => ({ ...x, concentrating: on })),
    {
      text: on ? `${f.name} концентрируется` : `${f.name} теряет концентрацию`,
      public: true,
    },
  );
}

/** What joins: a foe of the book (from any of its fights) or a person of the book. */
export type Joiner =
  | { readonly kind: 'foe'; readonly foe: Foe }
  | { readonly kind: 'person'; readonly person: Person };

/**
 * A creature joins at `cell` with initiative already rolled, placed in the order by it; the turn
 * stays with whoever has it.
 */
export function join(
  state: FightState,
  joiner: Joiner,
  cell: { x: number; y: number },
  init: number,
): FightState {
  const source = joiner.kind === 'foe' ? joiner.foe.key : joiner.person.key;
  const name0 = joiner.kind === 'foe' ? joiner.foe.name : joiner.person.name;
  const same = state.fighters.filter((f) => (f.source ?? f.id) === source).length;
  let n = same + 1;
  while (state.fighters.some((f) => f.id === `${source}#${String(n)}`)) n += 1;
  const stats = joiner.kind === 'foe' ? joiner.foe.statBlock : null;
  const fighter: Fighter = {
    id:
      same === 0 && !state.fighters.some((f) => f.id === source)
        ? source
        : `${source}#${String(n)}`,
    name: same === 0 ? name0 : `${name0} ${String(n)}`,
    side: joiner.kind === 'foe' ? 'hostile' : 'neutral',
    img:
      joiner.kind === 'foe'
        ? (joiner.foe.token?.src ?? null)
        : (joiner.person.mini?.src ?? joiner.person.img?.thumb ?? null),
    x: cell.x,
    y: cell.y,
    init,
    hp: stats ? stats.hitPoints.max : null,
    maxHp: stats ? stats.hitPoints.max : null,
    ac: stats ? stats.armorClass : null,
    kind: joiner.kind,
    source,
    conditions: [],
  };
  // After everyone with the same or a higher initiative.
  let at = state.fighters.findIndex((f) => f.init < init);
  if (at < 0) at = state.fighters.length;
  const fighters = [...state.fighters.slice(0, at), fighter, ...state.fighters.slice(at)];
  const turn = at <= state.turn && state.fighters.length > 0 ? state.turn + 1 : state.turn;
  return write(
    { ...state, fighters, turn },
    { text: `В бой вступает ${fighter.name} (инициатива ${String(init)})`, public: true },
  );
}

/** A creature leaves the fight (fled, dismissed); the turn passes on if it was its own. */
export function leave(state: FightState, id: string): FightState {
  const at = state.fighters.findIndex((f) => f.id === id);
  const f = state.fighters[at];
  if (!f) return state;
  const fighters = state.fighters.filter((x) => x.id !== id);
  let { turn, round } = state;
  if (at < turn) turn -= 1;
  else if (at === turn && turn >= fighters.length) {
    turn = 0;
    round += 1;
  }
  return write(
    { ...state, fighters, turn, round },
    { text: `${f.name} покидает бой`, public: true },
  );
}

/** The active creature acts after the next one: they change places, the next acts now. */
export function delay(state: FightState): FightState {
  const count = state.fighters.length;
  const now = state.fighters[state.turn];
  if (!now || count < 2 || state.turn === count - 1) return state;
  const fighters = [...state.fighters];
  const after = fighters[state.turn + 1] as Fighter;
  fighters[state.turn] = after;
  fighters[state.turn + 1] = now;
  return write({ ...state, fighters }, { text: `${now.name} откладывает ход`, public: true });
}

/** A figure moved to a cell, kept on the grid. */
export function moveFighter(
  state: FightState,
  grid: readonly [number, number],
  id: string,
  x: number,
  y: number,
  cost?: number,
): FightState {
  const [w, h] = grid;
  const cx = Math.max(0, Math.min(w - 1, Math.floor(x)));
  const cy = Math.max(0, Math.min(h - 1, Math.floor(y)));
  return {
    ...state,
    fighters: state.fighters.map((f, i) => {
      if (f.id !== id) return f;
      const moved = { ...f, x: cx, y: cy };
      if (i !== state.turn) return moved;
      const spent = cost ?? distanceFt(f, moved);
      return { ...moved, walked: (f.walked ?? 0) + spent, lastMove: spent };
    }),
  };
}

export interface HeroStatus {
  readonly temp?: number;
  readonly pending?: readonly string[];
  readonly asks?: readonly string[];
  readonly skipped?: readonly string[];
  readonly autoFailed?: readonly string[];
  readonly receipts?: readonly HurtReceipt[];
  readonly sentAt?: number;
  readonly device?: string;
  readonly hero: string;
  readonly hp: number;
  readonly max: number;
  readonly saves: DeathSaves;
  readonly at: number;
}

// An untouched, full-health placeholder can safely yield to a phone. A played
// character needs agreement, including temporary HP and death saves.
export function differsFromPhone(f: Fighter, status: HeroStatus): boolean {
  if (!f.byDm || f.hp === null) return false;
  const temp = f.temp ?? 0,
    ok = f.saves?.ok ?? 0,
    fail = f.saves?.fail ?? 0;
  if (!f.manual && f.hp === f.maxHp && !temp && !ok && !fail && f.heard === undefined) return false;
  return (
    f.hp !== status.hp ||
    f.maxHp !== status.max ||
    temp !== (status.temp ?? 0) ||
    ok !== status.saves.ok ||
    fail !== status.saves.fail
  );
}

/** A hero's hit points and death saves as the phone sent them; a fall or a death is told. */
export function heroStatus(
  state: FightState,
  status: HeroStatus,
  accounted = 0,
  choosePhone = false,
): FightState {
  const f = state.fighters.find((x) => x.kind === 'hero' && (x.source ?? x.id) === status.hero);
  if (!f) return state;
  if (!choosePhone && differsFromPhone(f, status)) return state;
  const was = f.hp;
  const wasDead = f.saves ? deathState(f.saves) === 'dead' : false;
  let next = update(state, f.id, (x) => ({
    ...x,
    hp: status.hp,
    temp: status.temp ?? 0,
    manual: false,
    maxHp: status.max,
    saves: status.saves,
    heard: status.at,
    byDm: false,
  }));
  if (f.byDm && (choosePhone || f.manual))
    return write(next, {
      text: `${f.name}: хиты переданы телефону (${String(status.hp)}/${String(status.max)})`,
    });
  // What the phone took off, for the summary: the DM's number is only said (finding 12).
  // Another class or level moves the maximum, and the hit points with it: that is no wound.
  const stood = was === null ? 0 : Math.max(0, was + status.max - (f.maxHp ?? status.max));
  if (was !== null && !f.byDm && f.heard !== undefined && status.hp + accounted < stood)
    next = write(next, {
      text: `${f.name}: на телефоне −${String(stood - status.hp - accounted)} (${String(status.hp)}/${String(status.max)})`,
      to: f.id,
      lost: stood - status.hp - accounted,
    });
  if (was !== null && was > 0 && status.hp === 0)
    next = write(next, { text: `${f.name} падает без сознания`, public: true, fell: f.id });
  if (was === 0 && status.hp > 0)
    next = write(next, { text: `${f.name} снова на ногах`, public: true });
  if (!wasDead && deathState(status.saves) === 'dead' && status.hp === 0)
    next = write(next, { text: `${f.name} погибает`, public: true });
  return next;
}

/**
 * The DM keeps a hero's hit points in this fight (offline Stage 1440): no phone tells them, or the
 * phone fell silent. From the numbers the fight already has, else from `hp`, else full at `max`;
 * a matching status or an explicit decision hands them back (`heroStatus`).
 */
export function keepHeroHp(state: FightState, id: string, max: number, hp?: number): FightState {
  const f = state.fighters.find((x) => x.id === id);
  if (f?.kind !== 'hero' || f.byDm) return state;
  const top = Math.max(1, Math.round(f.maxHp ?? max));
  const from = Math.max(0, Math.min(top, Math.round(f.hp ?? hp ?? top)));
  return write(
    update(state, id, (x) => ({
      ...x,
      hp: from,
      maxHp: top,
      byDm: true,
      manual: hp !== undefined || f.hp !== null,
    })),
    { text: `${f.name}: хиты ведёт мастер (${String(from)}/${String(top)})` },
  );
}
