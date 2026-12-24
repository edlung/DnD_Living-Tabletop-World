import { CONDITIONS, type Condition } from './conditions.ts';

/**
 * The fight's arithmetic (ADR 0078 §3, SRD 5.2.1), apart from the page: distance on the grid, an
 * attack's reach, advantage and disadvantage from conditions and distance, cover, the outcome
 * against armour class, a critical hit's dice, movement, concentration and death saving throws.
 */

export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** Squares of 5 feet; a diagonal step is 5 feet too (the SRD's grid). */
export const distanceFt = (a: Cell, b: Cell): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 5;

export interface AttackShape {
  readonly kind?: string;
  readonly reachFt?: number;
  readonly normalRangeFt?: number;
  readonly longRangeFt?: number;
  /** A melee weapon that can be thrown: near it strikes, farther it flies. */
  readonly thrown?: true;
}

export const isRanged = (attack: AttackShape): boolean =>
  attack.kind === 'ranged' || (attack.normalRangeFt !== undefined && !attack.thrown);

/** How far an attack reaches at all (a ranged one to its long range). */
export function attackRangeFt(attack: AttackShape): number {
  if (isRanged(attack) || attack.thrown) return attack.longRangeFt ?? attack.normalRangeFt ?? 30;
  return attack.reachFt ?? 5;
}

export type Mode = 'advantage' | 'disadvantage' | null;

export interface Reasoned {
  readonly mode: Mode;
  readonly reasons: readonly string[];
  /** Out of reach or range: the attack cannot be made from here. */
  readonly outOfReach: boolean;
}

/**
 * Advantage or disadvantage for an attack, with the reasons in the table's words. Any number of
 * reasons on both sides cancel to a plain roll, as the rules say.
 */
export function attackMode(input: {
  readonly attack: AttackShape;
  readonly attacker: readonly Condition[];
  readonly target: readonly Condition[];
  readonly distance: number;
  /** A creature hostile to the attacker within 5 feet of it, able to act. */
  readonly enemyClose: boolean;
}): Reasoned {
  const { attack, attacker, target, distance, enemyClose } = input;
  const up: string[] = [];
  const down: string[] = [];
  for (const c of attacker) {
    const rule = CONDITIONS[c.id];
    if (rule.attacks === 'advantage') up.push(`${rule.name}: преимущество`);
    if (rule.attacks === 'disadvantage') down.push(`${rule.name}: помеха`);
  }
  for (const c of target) {
    const rule = CONDITIONS[c.id];
    if (rule.against === 'advantage') up.push(`цель — ${rule.name.toLowerCase()}`);
    if (rule.against === 'disadvantage') down.push(`цель — ${rule.name.toLowerCase()}`);
    if (rule.against === 'prone') {
      if (distance <= 5) up.push('цель сбита с ног, удар вблизи');
      else down.push('цель сбита с ног, удар издали');
    }
  }
  const ranged = isRanged(attack) || (attack.thrown === true && distance > (attack.reachFt ?? 5));
  const outOfReach = distance > attackRangeFt(attack);
  if (ranged) {
    const normal = attack.normalRangeFt ?? attackRangeFt(attack);
    if (!outOfReach && distance > normal) down.push('дальше обычной дистанции');
    if (enemyClose) down.push('враг рядом со стрелком');
  }
  // Grappled gives disadvantage against anyone but the grappler, whom only the DM knows: the
  // condition's line on the slip says so, the roll is left to him.
  const mode: Mode =
    up.length > 0 && down.length === 0
      ? 'advantage'
      : down.length > 0 && up.length === 0
        ? 'disadvantage'
        : null;
  return { mode, reasons: [...up, ...down], outOfReach };
}

/** Cover from the square the target stands in: +2 for half, +5 for three-quarters. */
export function coverBonus(level: string | undefined): number {
  if (level === 'half') return 2;
  if (level === 'three-quarters') return 5;
  return 0;
}

export type Outcome = 'critical' | 'hit' | 'miss';

/** A natural 20 always hits and is critical, a natural 1 always misses. */
export function outcome(total: number, natural: 'twenty' | 'one' | null, ac: number): Outcome {
  if (natural === 'twenty') return 'critical';
  if (natural === 'one') return 'miss';
  return total >= ac ? 'hit' : 'miss';
}

/** A hit within 5 feet of a paralysed or unconscious creature is critical. */
export function closeCritical(target: readonly Condition[], distance: number): boolean {
  return distance <= 5 && target.some((c) => CONDITIONS[c.id].closeCrit === true);
}

export interface Damage {
  readonly count: number;
  readonly sides: number;
  readonly bonus: number;
}

/** "1к4+1", or with the dice doubled on a critical hit: "2к4+1". */
export function damageFormula(damage: Damage, critical = false): string {
  const count = damage.count * (critical ? 2 : 1);
  const bonus =
    damage.bonus === 0 ? '' : damage.bonus > 0 ? `+${String(damage.bonus)}` : String(damage.bonus);
  return `${String(count)}к${String(damage.sides)}${bonus}`;
}

/** The concentration saving throw's difficulty after damage: half of it, at least 10 (at most 30). */
export const concentrationDc = (damage: number): number =>
  Math.min(30, Math.max(10, Math.floor(damage / 2)));

/** Speed this turn: 0 under any condition that stops a creature. */
export function speedNow(speedFt: number, conditions: readonly Condition[]): number {
  return conditions.some((c) => CONDITIONS[c.id].speedZero === true) ? 0 : speedFt;
}

export interface Ground {
  readonly width: number;
  readonly height: number;
  readonly difficult: readonly Cell[];
  /** Squares a creature hostile to the mover stands in: it cannot pass them. */
  readonly blocked: readonly Cell[];
  /** Squares another creature stands in: it can pass them but not stop there. */
  readonly taken: readonly Cell[];
}

const key = (c: Cell) => `${String(c.x)}:${String(c.y)}`;

/**
 * Every square the mover can end its move in with `speedFt` feet: 5 feet a step (a diagonal too),
 * 10 into difficult ground, never through an enemy, never stopping on another creature.
 */
function distances(from: Cell, speedFt: number, ground: Ground, until?: Cell): Map<string, number> {
  const difficult = new Set(ground.difficult.map(key));
  const blocked = new Set(ground.blocked.map(key));
  const best = new Map<string, number>([[key(from), 0]]);
  const queue: { cell: Cell; spent: number }[] = [{ cell: from, spent: 0 }];
  while (queue.length > 0) {
    queue.sort((a, b) => a.spent - b.spent);
    const { cell, spent } = queue.shift() as { cell: Cell; spent: number };
    if (until && key(cell) === key(until)) break;
    if (spent > (best.get(key(cell)) ?? Infinity)) continue;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        if (dx === 0 && dy === 0) continue;
        const next = { x: cell.x + dx, y: cell.y + dy };
        if (next.x < 0 || next.y < 0 || next.x >= ground.width || next.y >= ground.height) continue;
        if (blocked.has(key(next))) continue;
        const cost = spent + (difficult.has(key(next)) ? 10 : 5);
        if (cost > speedFt || cost >= (best.get(key(next)) ?? Infinity)) continue;
        best.set(key(next), cost);
        queue.push({ cell: next, spent: cost });
      }
    }
  }
  return best;
}
export function moveCost(from: Cell, to: Cell, ground: Ground): number {
  return distances(from, Infinity, ground, to).get(key(to)) ?? distanceFt(from, to);
}
export function reachable(from: Cell, speedFt: number, ground: Ground): Cell[] {
  const best = distances(from, speedFt, ground);
  const taken = new Set(ground.taken.map(key));
  return [...best.keys()]
    .filter((k) => k !== key(from) && !taken.has(k))
    .map((k) => {
      const [x, y] = k.split(':').map(Number);
      return { x: x ?? 0, y: y ?? 0 };
    });
}

/** The first free square around `near`, ring by ring (a joining creature's place). */
export function freeCellNear(
  near: Cell,
  width: number,
  height: number,
  taken: readonly Cell[],
): Cell {
  const used = new Set(taken.map(key));
  for (let ring = 0; ring < Math.max(width, height); ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const cell = { x: near.x + dx, y: near.y + dy };
        if (cell.x < 0 || cell.y < 0 || cell.x >= width || cell.y >= height) continue;
        if (!used.has(key(cell))) return cell;
      }
    }
  }
  return near;
}

export interface DeathSaves {
  readonly ok: number;
  readonly fail: number;
}

export type DeathState = 'dying' | 'stable' | 'dead' | 'up';

/** What three successes or three failures mean. */
export const deathState = (saves: DeathSaves): DeathState =>
  saves.fail >= 3 ? 'dead' : saves.ok >= 3 ? 'stable' : 'dying';

/**
 * A death saving throw: 10 or more a success, below a failure, a 1 two failures, a 20 one hit point
 * back (`up`) with the saves cleared.
 */
export function deathSave(
  saves: DeathSaves,
  d20: number,
): { saves: DeathSaves; state: DeathState } {
  if (d20 === 20) return { saves: { ok: 0, fail: 0 }, state: 'up' };
  const next =
    d20 === 1
      ? { ok: saves.ok, fail: Math.min(3, saves.fail + 2) }
      : d20 >= 10
        ? { ok: Math.min(3, saves.ok + 1), fail: saves.fail }
        : { ok: saves.ok, fail: Math.min(3, saves.fail + 1) };
  return { saves: next, state: deathState(next) };
}

/** Damage taken at 0 hit points: a failure, two from a critical hit. */
export function hurtAtZero(saves: DeathSaves, critical: boolean): DeathSaves {
  return { ok: saves.ok, fail: Math.min(3, saves.fail + (critical ? 2 : 1)) };
}
