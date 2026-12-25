import {
  balanced,
  heroDamage,
  heroHp,
  type FightKind,
  type HeroLike,
  type Stats,
} from '../../apps/table/src/fight/balance.ts';

/**
 * A fight rolled with dice (ADR 0127): the foes, as the book writes them, counted by the app's own
 * `balanced`, then thousands of plain fights to the end. It answers one question — how many foes suit so many heroes — and
 * knows nothing of a fight's aim, ground, words or of foes who leave at half their strength.
 */
export interface Odds {
  readonly rounds: number;
  /** The share of the party's hit points lost, of fights where a hero fell, of fights lost. */
  readonly loss: number;
  readonly falls: number;
  readonly lost: number;
}

/** The same rolls every time: a run can be repeated and compared. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const FRONT = new Set(['fighter', 'paladin', 'barbarian', 'monk', 'cleric', 'rogue']);
const TWICE = new Set(['fighter', 'paladin', 'ranger', 'barbarian', 'warlock']);
const HEALS: Readonly<Record<string, number>> = { cleric: 3, druid: 2, bard: 2 };

const swings = (classId: string, level: number): number =>
  classId === 'monk' ? (level >= 5 ? 3 : 2) : level >= 5 && TWICE.has(classId) ? 2 : 1;

const measure = ({ damage }: Stats['attacks'][number]): number =>
  (damage.count * (damage.sides + 1)) / 2 + damage.bonus;

export function rollFights(
  heroes: readonly HeroLike[],
  level: number,
  foes: Readonly<Record<string, Stats>>,
  kind: FightKind,
  runs: number,
  random: () => number = seeded(20261225),
): Odds {
  const counted = Object.values(balanced(heroes, level, foes, kind).foes);
  const pool = counted.reduce((sum, foe) => sum + foe.hitPoints.max, 0);
  const ac = counted.reduce((sum, foe) => sum + foe.armorClass * foe.hitPoints.max, 0) / pool;
  const d = (sides: number): number => 1 + Math.floor(random() * sides);
  const party = heroes.map((hero) => {
    const classId = hero.sheet.classes[0]?.classId ?? '';
    const blows = swings(classId, level);
    const hit = Math.min(0.95, Math.max(0.05, (26 + Math.floor((level - 1) / 4) - ac) / 20));
    return {
      hp: heroHp(hero, level),
      ac: hero.sheet.armorClass,
      quick: Math.floor((hero.sheet.abilities.dex - 10) / 2),
      heals: HEALS[classId] ?? 0,
      front: FRONT.has(classId) ? 2 : 1,
      blows,
      hit,
      blow: heroDamage(hero, level, ac, counted.length) / (blows * hit),
    };
  });
  const whole = party.reduce((sum, hero) => sum + hero.hp, 0);
  const total = { rounds: 0, loss: 0, falls: 0, lost: 0 };

  for (let run = 0; run < runs; run += 1) {
    const us = party.map((hero) => ({ ...hero, now: hero.hp, heals: hero.heals }));
    const them = counted.map((foe) => ({
      foe,
      now: foe.hitPoints.max,
      rally: foe.moves?.some((move) => move.id === 'rally') ?? false,
      heavy: foe.moves?.some((move) => move.id === 'heavy') ?? false,
      ready: true,
    }));
    const order = [
      ...us.map((hero) => ({ hero, foe: null, at: d(20) + hero.quick })),
      ...them.map((foe) => ({ hero: null, foe, at: d(20) + 1 })),
    ].sort((a, b) => b.at - a.at);
    const standing = () => them.filter((one) => one.now > 0);
    const upright = () => us.filter((one) => one.now > 0);
    let fell = false;
    let rounds = 0;
    while (rounds < 20 && standing().length && upright().length) {
      rounds += 1;
      for (const { hero, foe } of order) {
        if (!standing().length || !upright().length) break;
        if (hero) {
          if (hero.now <= 0) continue;
          const down = hero.heals > 0 ? us.find((one) => one.now <= 0) : undefined;
          if (down) {
            hero.heals -= 1;
            down.now = d(4) + d(4) + 3;
          }
          for (let i = 0; i < hero.blows; i += 1) {
            // Seven blows of ten fall on the most wounded foe, the rest on whoever is near.
            const left = standing();
            const weakest = [...left].sort((a, b) => a.now - b.now)[0];
            const aim = random() < 0.7 ? weakest : left[Math.floor(random() * left.length)];
            if (aim && random() < hero.hit)
              aim.now -= hero.blow * (0.45 + random() * 1.1) * (random() < 0.05 ? 1.6 : 1);
          }
        } else if (foe.now > 0) {
          const { hitPoints, attacks, attacksPerAction } = foe.foe;
          if (foe.rally && foe.now < hitPoints.max / 2) {
            foe.rally = false;
            foe.now += hitPoints.max * 0.2;
          }
          if (!foe.ready && d(6) >= 5) foe.ready = true;
          const attack = [...attacks].sort((a, b) => measure(b) - measure(a))[0];
          if (!attack) continue;
          for (let i = 0; i < attacksPerAction; i += 1) {
            const left = upright();
            let lot = random() * left.reduce((sum, one) => sum + one.front, 0);
            const aim = left.find((one) => (lot -= one.front) <= 0) ?? left[0];
            const roll = d(20);
            if (!aim || roll === 1 || (roll < 20 && roll + attack.bonus < aim.ac)) continue;
            const heavy = foe.heavy && foe.ready;
            if (heavy) foe.ready = false;
            let hurt = attack.damage.bonus;
            const dice = attack.damage.count * (roll === 20 ? 2 : 1) * (heavy ? 2 : 1);
            for (let n = 0; n < dice; n += 1) hurt += d(attack.damage.sides);
            total.loss += Math.min(hurt, aim.now) / whole;
            aim.now -= hurt;
            fell ||= aim.now <= 0;
          }
        }
      }
    }
    total.rounds += rounds;
    if (fell) total.falls += 1;
    if (standing().length) total.lost += 1;
  }
  return {
    rounds: total.rounds / runs,
    loss: total.loss / runs,
    falls: total.falls / runs,
    lost: total.lost / runs,
  };
}
