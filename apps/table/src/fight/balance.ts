import { draconicHp, HIT_DIE } from '../levels.ts';
import { WEAPONS } from '../words.ts';

/**
 * A book's fights counted for the party that plays them (offline Stage 1640, ADR 0104). The
 * editions' foes were written lightly — a median foe had 14 hit points and hit at +3 for 4.5 — and
 * the same for three heroes or eight; with the heroes in armour (Stage 1631) most fights could not
 * hurt a party at all. Here each fight of each party size gets what the owner asked for: an
 * ordinary fight spends about a third of the party's hit points over three or four rounds, and the
 * book's last fight more than half over five.
 *
 * It is a count, not a simulation: what the heroes deal a round against the foes' armour, what the
 * foes deal against the heroes', the foes falling one by one. The foes keep who they are — their
 * number, names, pictures, kinds of attack and their shares of the fight's hit points and damage —
 * and get the armour class, attack bonus, hit points and damage dice the count gives.
 */
type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export interface HeroLike {
  readonly sheet: {
    readonly classes: readonly { readonly classId: string; readonly level: number }[];
    readonly abilities: Readonly<Record<Ability, number>>;
    readonly armorClass: number;
    readonly hitPoints: { readonly max: number };
  };
  readonly weapons: readonly { readonly id: string }[];
}

export interface Attack {
  readonly name: string;
  readonly bonus: number;
  readonly damage: {
    readonly count: number;
    readonly sides: number;
    readonly bonus: number;
    readonly type: string;
  };
  readonly [more: string]: unknown;
}

export interface Move {
  readonly id: 'heavy' | 'rally' | 'shove' | 'mark' | 'guard';
  readonly name: string;
  readonly text: string;
}

export interface Stats {
  readonly armorClass: number;
  readonly hitPoints: { readonly max: number; readonly current?: number };
  readonly attacksPerAction: number;
  readonly attacks: readonly Attack[];
  readonly moves?: readonly Move[];
  readonly [more: string]: unknown;
}

export type FightKind = 'ordinary' | 'final';

/** What a fight is counted to be: said to the DM on the fight's page. */
export interface Gauge {
  readonly kind: FightKind;
  readonly level: number;
  readonly heroes: number;
  /** Rounds the fight lasts, and the share of the party's hit points it costs, in percent. */
  readonly rounds: number;
  readonly loss: number;
}

export const TARGET: Readonly<
  Record<FightKind, { readonly rounds: number; readonly loss: number }>
> = {
  ordinary: { rounds: 3.5, loss: 0.32 },
  final: { rounds: 5, loss: 0.56 },
};

/** How hard a fight of the master's own is meant to be (ADR 0121, ADR 0124), in the count's own terms. */
export type Strength = 'light' | 'ordinary' | 'hard';
export const STRENGTHS: Readonly<
  Record<Strength, { readonly kind: FightKind; readonly rounds: number; readonly loss: number }>
> = {
  light: { kind: 'ordinary', rounds: 2, loss: 0.15 },
  ordinary: { kind: 'ordinary', rounds: 3.5, loss: 0.32 },
  hard: { kind: 'final', rounds: 5, loss: 0.5 },
};

const mod = (score: number): number => Math.floor((score - 10) / 2);
const proficiency = (level: number): number => 2 + Math.floor((level - 1) / 4);
/** The chance a d20 + `bonus` meets `ac`: a 1 always misses, a 20 always hits. */
export const hitChance = (bonus: number, ac: number): number =>
  Math.min(0.95, Math.max(0.05, (21 + bonus - ac) / 20));
const dieAverage = (dice: string): number => {
  const [count = '1', sides = '6'] = dice.split('к');
  return (Number(count) * (Number(sides) + 1)) / 2;
};

/** A hero's hit points at `level`, by the class's die at its average and Constitution. */
export function heroHp(hero: HeroLike, level: number): number {
  const first = hero.sheet.classes[0];
  const die = HIT_DIE[first?.classId ?? ''] ?? 8;
  const gained = Math.max(0, level - (first?.level ?? level));
  const id = first?.classId ?? '';
  return (
    hero.sheet.hitPoints.max +
    gained * (die / 2 + 1 + mod(hero.sheet.abilities.con)) +
    (gained > 0 ? draconicHp(id, level) - draconicHp(id, first?.level ?? level) : 0)
  );
}

/**
 * What a hero deals a round, on average over a fight of about four rounds, against armour class
 * `ac`: the best weapon (a fighter's second attack from the fifth level, a rogue's sneak attack),
 * or a caster's cantrip with the spells a fight is worth — a ray or missiles, a fireball from the
 * fifth level against several foes, a cleric's spiritual weapon.
 */
export function heroDamage(hero: HeroLike, level: number, ac: number, foes: number): number {
  const a = hero.sheet.abilities;
  const classId = hero.sheet.classes[0]?.classId ?? '';
  const prof = proficiency(level);
  const strike = hero.weapons
    .map(({ id }) => {
      const weapon = WEAPONS[id];
      if (!weapon) return null;
      const by = weapon.ranged
        ? mod(a.dex)
        : weapon.finesse
          ? Math.max(mod(a.str), mod(a.dex))
          : mod(a.str);
      return { hit: hitChance(prof + by, ac), damage: dieAverage(weapon.dice) + by };
    })
    .filter((x) => x !== null)
    .sort((x, y) => y.hit * y.damage - x.hit * x.damage)[0] ?? {
    hit: hitChance(prof, ac),
    damage: 2,
  };
  const twice = level >= 5 ? 2 : 1;
  // A Sorcerer casts what a Wizard casts, with Charisma.
  if (classId === 'wizard' || classId === 'sorcerer') {
    const hit = hitChance(prof + mod(classId === 'wizard' ? a.int : a.cha), ac);
    const bolt = twice * 5.5 * hit;
    // Four rounds: the two best spells, then cantrips.
    const ray = 21 * hit;
    const ball = level >= 5 ? 28 * 0.75 * Math.min(3, Math.max(1, foes)) : 10.5;
    return (Math.max(ray, ball) + Math.min(ray, ball) + 2 * bolt) / 4;
  }
  if (classId === 'cleric') {
    const hit = hitChance(prof + mod(a.wis), ac);
    const flame = twice * 4.5 * hit;
    const weapon = (4.5 + mod(a.wis)) * hit * 0.75;
    return Math.max(flame, strike.hit * strike.damage) + weapon;
  }
  if (classId === 'rogue') return strike.hit * (strike.damage + Math.ceil(level / 2) * 3.5);
  if (classId === 'fighter') return strike.hit * strike.damage * (twice + 0.25);
  // A Paladin strikes as a fighter does, and smites with about every other slot of a fight.
  if (classId === 'paladin') return strike.hit * (strike.damage * twice + 9 * 0.4);
  // A Ranger's mark adds a die to each blow, the Hunter's prey a die a round.
  if (classId === 'ranger') return strike.hit * ((strike.damage + 3.5) * twice + 4.5 * 0.8);
  // A Warlock's blast — a beam, two from the fifth level — with Charisma from the second level
  // and the hex's die on each beam that hits.
  if (classId === 'warlock') {
    const beams = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
    const hit = hitChance(prof + mod(a.cha), ac);
    return hit * beams * (5.5 + (level >= 2 ? Math.max(0, mod(a.cha)) : 0) + 3.5);
  }
  // A Druid's wisp each round, and from the third level a moonbeam that burns a foe three rounds
  // of four (half on a save).
  if (classId === 'druid') {
    const hit = hitChance(prof + mod(a.wis), ac);
    const fails = Math.min(0.95, Math.max(0.05, (7 + prof + mod(a.wis)) / 20));
    const wisp = (twice * 4.5 + (level >= 7 ? Math.max(0, mod(a.wis)) : 0)) * hit;
    return wisp * 0.75 + (level >= 3 ? 11 : 9) * (0.5 + fails / 2) * 0.75;
  }
  // A Bard mocks with a cantrip, and every other round spends a slot on whispers (half on a
  // save). What the inspiration die saves the party the count leaves to the table.
  if (classId === 'bard') {
    const fails = Math.min(0.95, Math.max(0.05, (7 + prof + mod(a.cha)) / 20));
    return (twice * 3.5 * fails + 10.5 * (0.5 + fails / 2)) / 2;
  }
  // A Monk strikes with the class's die on Dexterity: once (twice from the fifth level), a bonus
  // strike, and a flurry every other round.
  if (classId === 'monk') {
    const hit = hitChance(prof + Math.max(mod(a.str), mod(a.dex)), ac);
    const die = level >= 17 ? 6.5 : level >= 11 ? 5.5 : level >= 5 ? 4.5 : 3.5;
    return hit * (die + Math.max(mod(a.str), mod(a.dex))) * (twice + 1.5);
  }
  // A Barbarian's rage adds to each blow; the reckless attack is counted with the Berserker's dice.
  if (classId === 'barbarian')
    return Math.min(0.95, strike.hit + 0.15) * (strike.damage + (level >= 9 ? 3 : 2)) * twice + 3.5;
  return strike.hit * strike.damage;
}

const perHit = (attack: Attack): number =>
  (attack.damage.count * (attack.damage.sides + 1)) / 2 + attack.damage.bonus;

/** The party and the foes as the count sees them. */
function numbers(heroes: readonly HeroLike[], level: number, foes: readonly Stats[]) {
  const hp = heroes.reduce((sum, hero) => sum + heroHp(hero, level), 0);
  // A Druid heals as well, but has the beam to keep up: half a healer.
  const healers = heroes.reduce((sum, hero) => {
    const classId = hero.sheet.classes[0]?.classId;
    return sum + (classId === 'cleric' ? 1 : classId === 'druid' ? 0.5 : 0);
  }, 0);
  const ac =
    heroes.reduce((sum, hero) => sum + hero.sheet.armorClass, 0) / Math.max(1, heroes.length);
  const pool = foes.reduce((sum, foe) => sum + foe.hitPoints.max, 0);
  const foeAc =
    foes.reduce((sum, foe) => sum + foe.armorClass * foe.hitPoints.max, 0) / Math.max(1, pool);
  const dealt = heroes.reduce((sum, hero) => sum + heroDamage(hero, level, foeAc, foes.length), 0);
  return { hp: hp * (1 + 0.1 * healers), ac, pool, dealt };
}

const moveBoost = (foe: Stats): number => (foe.moves?.some((m) => m.id === 'heavy') ? 1.25 : 1);
const moveHp = (foe: Stats): number => (foe.moves?.some((m) => m.id === 'rally') ? 1.2 : 1);

/** What a foe deals a round against armour class `ac`, by its strongest attack. */
export function foeDamage(foe: Stats, ac: number): number {
  const best = Math.max(
    0,
    ...foe.attacks.map((attack) => hitChance(attack.bonus, ac) * perHit(attack)),
  );
  return best * foe.attacksPerAction * moveBoost(foe);
}

/**
 * The fight as counted: how many rounds the party needs, and what the foes deal meanwhile — each
 * foe for as long as it stands, the party bringing them down one after another.
 */
export function gauge(
  heroes: readonly HeroLike[],
  level: number,
  foes: readonly Stats[],
  kind: FightKind,
): Gauge {
  const party = numbers(heroes, level, foes);
  const pool = foes.reduce((sum, foe) => sum + foe.hitPoints.max * moveHp(foe), 0);
  const rounds = pool / Math.max(1, party.dealt);
  // Foes fall in the order of their hit points; each deals damage until its turn to fall comes.
  let fallen = 0;
  let taken = 0;
  for (const foe of [...foes].sort((x, y) => x.hitPoints.max - y.hitPoints.max)) {
    fallen += foe.hitPoints.max * moveHp(foe);
    taken += foeDamage(foe, party.ac) * (fallen / Math.max(1, party.dealt));
  }
  return {
    kind,
    level,
    heroes: heroes.length,
    rounds: Math.round(rounds * 10) / 10,
    loss: Math.round((taken / Math.max(1, party.hp)) * 100),
  };
}

const MOVES: Readonly<Record<Move['id'], (level: number, foe: Stats) => Move>> = {
  heavy: () => ({
    id: 'heavy',
    name: 'Тяжёлый удар (перезарядка 5–6)',
    text: 'Вместо обычной атаки. При попадании кости урона бросаются дважды. В начале каждого своего хода бросьте к6: на 5–6 приём готов снова.',
  }),
  rally: (_level, foe) => ({
    id: 'rally',
    name: 'Собраться (один раз за бой)',
    text: `Бонусным действием, когда хитов осталось меньше половины: восстанавливает ${String(Math.max(2, Math.round(foe.hitPoints.max * 0.2)))} хитов.`,
  }),
  shove: (level) => ({
    id: 'shove',
    name: 'Натиск',
    text: `Вместо одной атаки. Цель в 5 футах делает спасбросок Силы Сл ${String(10 + proficiency(level))}; при провале её отбрасывает на 10 футов и она сбита с ног.`,
  }),
  mark: (level) => ({
    id: 'mark',
    name: 'Отвлечь',
    text: `Бонусным действием. Цель в 30 футах делает спасбросок Мудрости Сл ${String(10 + proficiency(level))}; при провале её следующая атака в этом раунде — с помехой.`,
  }),
  guard: () => ({
    id: 'guard',
    name: 'Прикрыть',
    text: 'Пока стоит на ногах, атаки по его союзникам в 5 футах от него — с помехой.',
  }),
};

function hash(text: string): number {
  let sum = 7;
  for (let i = 0; i < text.length; i += 1) sum = (sum * 31 + text.charCodeAt(i)) % 9973;
  return sum;
}

/** The moves a fight's foes get: its leader one, the book's last fight's leader two. */
function movesFor(key: string, foe: Stats, level: number, kind: FightKind, alone: boolean): Move[] {
  if (kind === 'final') return [MOVES.heavy(level, foe), MOVES.rally(level, foe)];
  const ranged = foe.attacks.every((attack) => attack['kind'] === 'ranged');
  const pick: Move['id'] = ranged
    ? 'mark'
    : alone
      ? 'shove'
      : ((['shove', 'guard', 'mark'] as const)[hash(key) % 3] ?? 'shove');
  return [MOVES[pick](level, foe)];
}

/** Dice near an average: the attack's own die, as many as it takes, the rest as a bonus. */
export function diceNear(
  average: number,
  sides: number,
): { count: number; sides: number; bonus: number } {
  const die = Math.max(4, sides);
  const one = (die + 1) / 2;
  if (average <= one) return { count: 1, sides: average < 2.5 ? 4 : die, bonus: 0 };
  const count = Math.max(1, Math.floor((average * 0.8) / one));
  return { count, sides: die, bonus: Math.max(0, Math.round(average - count * one)) };
}

/**
 * A fight's foes counted for the party: the same foes, with the numbers that make the fight what
 * its kind asks. `foes` by key, as the edition wrote them.
 */
export function balanced<T extends Stats>(
  heroes: readonly HeroLike[],
  level: number,
  foes: Readonly<Record<string, T>>,
  kind: FightKind,
  target: { readonly rounds: number; readonly loss: number } = TARGET[kind],
): { foes: Record<string, T>; gauge: Gauge } {
  const keys = Object.keys(foes);
  const written = keys.map((key) => foes[key]).filter((foe): foe is T => foe !== undefined);
  if (!written.length || !heroes.length)
    return { foes: { ...foes }, gauge: gauge(heroes, level, written, kind) };
  const prof = proficiency(level);
  // The leader: the foe with most hit points.
  const leader = [...written].sort((x, y) => y.hitPoints.max - x.hitPoints.max)[0];
  const armored = written.map((foe) => {
    const base = 11 + Math.floor(level / 2) + (kind === 'final' && foe === leader ? 2 : 0);
    return Math.min(17, Math.max(foe.armorClass, base));
  });
  const withMoves = written.map((foe, i) => ({
    ...foe,
    armorClass: armored[i] ?? foe.armorClass,
    ...(foe === leader
      ? { moves: movesFor(keys[i] ?? '', foe, level, kind, written.length === 1) }
      : {}),
  }));
  // Hit points: what the party deals in the rounds the fight should last, shared as written.
  const party = numbers(heroes, level, withMoves);
  const pool = written.reduce((sum, foe) => sum + foe.hitPoints.max, 0);
  const wanted = party.dealt * target.rounds;
  const sized = withMoves.map((foe) => {
    const max = Math.max(6, Math.round((wanted * (foe.hitPoints.max / pool)) / moveHp(foe)));
    return { ...foe, hitPoints: { ...foe.hitPoints, max, current: max } };
  });
  // Damage: what the fight should cost, shared as written, each foe for as long as it stands.
  const weakest = Math.min(...heroes.map((hero) => heroHp(hero, level)));
  const shares = written.map(
    (foe) => Math.max(1, ...foe.attacks.map(perHit)) * foe.attacksPerAction,
  );
  const order = [...sized.keys()].sort(
    (x, y) => (sized[x]?.hitPoints.max ?? 0) - (sized[y]?.hitPoints.max ?? 0),
  );
  let fallen = 0;
  const stands = new Map<number, number>();
  for (const i of order) {
    const foe = sized[i];
    if (!foe) continue;
    fallen += foe.hitPoints.max * moveHp(foe);
    stands.set(i, fallen / Math.max(1, party.dealt));
  }
  const weight = shares.reduce((sum, share, i) => sum + share * (stands.get(i) ?? 1), 0);
  const cost = target.loss * party.hp;
  const out = sized.map((foe, i) => {
    const bonus =
      prof + 2 + (kind === 'final' ? 1 : 0) + (kind === 'final' && written[i] === leader ? 1 : 0);
    const hit = hitChance(bonus, party.ac);
    const round = (cost * (shares[i] ?? 1)) / Math.max(1, weight) / moveBoost(foe);
    // No blow takes most of the weakest hero: more attacks in place of a heavier one.
    let attacks = Math.max(1, foe.attacksPerAction);
    while (attacks < 3 && round / (attacks * hit) > weakest * 0.45) attacks += 1;
    const average = Math.max(2, round / (attacks * hit));
    const strongest = Math.max(1, ...foe.attacks.map(perHit));
    return {
      ...foe,
      attacksPerAction: attacks,
      attacks: foe.attacks.map((attack) => ({
        ...attack,
        bonus,
        damage: {
          ...attack.damage,
          // A second attack of the foe keeps its measure beside the first.
          ...diceNear(average * (perHit(attack) / strongest), attack.damage.sides),
        },
      })),
    };
  });
  // The moves' words speak of the foe as counted (what «Собраться» gives back).
  const told = out.map((foe) =>
    foe.moves ? { ...foe, moves: foe.moves.map((move) => MOVES[move.id](level, foe)) } : foe,
  );
  const made = Object.fromEntries(keys.map((key, i) => [key, told[i]])) as Record<string, T>;
  return { foes: made, gauge: gauge(heroes, level, told, kind) };
}
