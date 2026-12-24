import { freeCellNear } from './fight/rules.ts';

/**
 * Who plays (offline Stage 1630, ADR 0101). A book's smallest table is three, and the owner's own
 * table of three is two men and a woman: the three heroes a book offers first are two men and a
 * woman wherever the book's own trio is not. With more players nobody can know who they are, so
 * the DM picks the heroes from everyone the book has.
 */
export interface Listed {
  readonly key: string;
  readonly gender?: 'm' | 'f' | undefined;
  /** The hero's class, to keep the party's trades when one hero steps aside for another. */
  readonly trade: string;
}

const count = (party: readonly Listed[], gender: 'm' | 'f'): number =>
  party.filter((hero) => hero.gender === gender).length;

/**
 * The book's trio made two men and a woman with as few changes as it takes: a hero of the gender
 * there is too much of steps aside for one the book has of the other — of the same class when
 * there is one, else of a class the trio lacks, else anyone. A book that cannot field such a trio
 * keeps its own.
 */
export function twoMenOneWoman(roster: readonly Listed[], authored: readonly string[]): string[] {
  const party = authored
    .map((key) => roster.find((hero) => hero.key === key))
    .filter((hero): hero is Listed => hero !== undefined);
  if (party.length !== 3 || party.some((hero) => !hero.gender)) return [...authored];
  for (let guard = 0; guard < 3; guard += 1) {
    const men = count(party, 'm');
    if (men === 2) break;
    const needed = men < 2 ? 'm' : 'f';
    const spare = roster.filter((hero) => hero.gender === needed && !party.includes(hero));
    if (!spare.length) return [...authored];
    // The one who steps aside: the last of the surplus gender whose class someone spare shares.
    const surplus = party.filter((hero) => hero.gender !== needed);
    const leaving =
      [...surplus].reverse().find((hero) => spare.some((s) => s.trade === hero.trade)) ??
      surplus[surplus.length - 1];
    if (!leaving) return [...authored];
    const trades = new Set(party.filter((hero) => hero !== leaving).map((hero) => hero.trade));
    const coming =
      spare.find((hero) => hero.trade === leaving.trade) ??
      spare.find((hero) => !trades.has(hero.trade)) ??
      spare[0];
    if (!coming) return [...authored];
    party[party.indexOf(leaving)] = coming;
  }
  return count(party, 'm') === 2 && count(party, 'f') === 1
    ? party.map((hero) => hero.key)
    : [...authored];
}

/**
 * A press on a hero in «Кто играет»: in or out of the party, while the number stays one the book
 * is written for. Answers the new party in the book's order, or null when the press cannot be.
 */
export function toggled(
  roster: readonly string[],
  party: readonly string[],
  key: string,
  sizes: readonly number[],
): string[] | null {
  if (!roster.includes(key)) return null;
  const next = party.includes(key) ? party.filter((k) => k !== key) : [...party, key];
  if (!sizes.includes(next.length)) return null;
  return roster.filter((k) => next.includes(k));
}

/**
 * A fight's party seats for the heroes at the table. A book's fight names the heroes it was
 * written with; with another pick each of them still at the table keeps the seat, and the others
 * take the seats left empty, in the book's order. A seat nobody takes is not drawn.
 */
export function seated<T extends { readonly entity: string; readonly side: string }>(
  combatants: readonly T[],
  who: readonly string[],
): T[] {
  const kept = new Set(
    combatants.filter((c) => c.side === 'party' && who.includes(c.entity)).map((c) => c.entity),
  );
  const coming = who.filter((key) => !kept.has(key));
  return combatants.flatMap((c) => {
    if (c.side !== 'party' || kept.has(c.entity)) return [c];
    const hero = coming.shift();
    return hero === undefined ? [] : [{ ...c, entity: hero }];
  });
}

/**
 * The seats of a table larger than the fight was written for (ADR 0122): whoever has none stands
 * beside the party, on the nearest free square of the board.
 */
export function crowded<
  T extends {
    readonly entity: string;
    readonly side: string;
    readonly position: { readonly x: number; readonly y: number };
  },
>(combatants: readonly T[], who: readonly string[], [w, h]: readonly [number, number]): T[] {
  const all = [...combatants];
  const party = combatants.filter((c) => c.side === 'party');
  const [first] = party;
  if (!first) return all;
  const missing = who.filter((key) => !party.some((c) => c.entity === key));
  // Not at the very edge while there is room inside: half a figure would hang over it.
  const edge = [
    ...Array.from({ length: w }, (_, x) => [
      { x, y: 0 },
      { x, y: h - 1 },
    ]).flat(),
    ...Array.from({ length: h }, (_, y) => [
      { x: 0, y },
      { x: w - 1, y },
    ]).flat(),
  ];
  missing.forEach((entity, i) => {
    const beside = party[i % party.length] ?? first;
    const taken = all.map((c) => c.position);
    const inside = freeCellNear(beside.position, w, h, [...taken, ...edge]);
    const full = taken.some((c) => c.x === inside.x && c.y === inside.y);
    const position = full ? freeCellNear(beside.position, w, h, taken) : inside;
    all.push({ ...beside, entity, position });
  });
  return all;
}
