import { standsLow } from '../../fight/stations.ts';
import { h, type Html } from '../../html.ts';
import { figureName } from '../../short-names.ts';
import { cx } from '../view.ts';

/**
 * What ails the figures of the printed board, and where it is written. Figures that stand together
 * share one slip, which names them by the number they wear or by name; a slip lies where nobody
 * stands. Nothing is measured: every place is weighed on three boards, from the narrowest there is
 * to a laptop's, in the slip's own letters; on a wider one a slip only shrinks towards its figure.
 */
export interface Standing {
  readonly id: string;
  readonly name: string;
  /** The square. */
  readonly x: number;
  readonly y: number;
  /** The names of its conditions; most have none and are only in the way. */
  readonly ails: readonly string[];
  readonly down: boolean;
}
type Side = 'below' | 'above' | 'right' | 'left';
interface Key {
  readonly id: string;
  /** The number the figure wears, when no other wears it; else what it is called. */
  readonly number: string | null;
  readonly name: string;
}
interface Line {
  readonly keys: readonly Key[];
  readonly words: string;
}
export interface Slip {
  readonly of: readonly Standing[];
  readonly side: Side;
  /** The point of the board it hangs on, in shares of its width and height. */
  readonly x: number;
  readonly y: number;
  /** One figure's and right beside it: a point shows whose. Any other names its owners. */
  readonly points: boolean;
  readonly lines: readonly Line[];
}

/**
 * How wide and how high a board can be in letters of the slip: on a phone 320 px wide, on a usual
 * phone or a tablet, on a laptop.
 */
const BOARDS = [
  { wide: 23, tall: 26 },
  { wide: 30, tall: 32 },
  { wide: 46, tall: 40 },
] as const;
/** Of the letters' size: a letter of the widest words, a number, a line, the margins, the way to the figure. */
const [LETTER, NUMBER, LINE, MARGIN, WAY] = [0.56, 1.7, 1.4, 1, 0.3];
/** `max-width` of the slip and the least a figure is wide (26 px), in `styles/board.css`. */
const [WIDEST, FIGURE] = [21, 2.17];
/** What it costs to write of figures that do not stand together on one slip: as much as to hide somebody. */
const JOIN = 6;
/** Squares from its figures: farther off nobody would look for it. */
const FAR = 7;

export const numberOf = (name: string): string | null => /\s(\d+)$/.exec(name)?.[1] ?? null;

type Box = readonly [left: number, top: number, right: number, bottom: number];
const shared = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Side by side, or marked by the same blow with one square between them. */
const together = (a: Standing, b: Standing): boolean => {
  const apart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  return apart <= 1 || (apart === 2 && a.ails.join() === b.ails.join());
};

function groupsOf(marked: readonly Standing[]): Standing[][] {
  let groups: Standing[][] = [];
  for (const one of marked) {
    const near = groups.filter((group) => group.some((other) => together(one, other)));
    groups = [...groups.filter((group) => !near.includes(group)), [...near.flat(), one]];
  }
  return groups;
}

/** Those with the same conditions stand in one line. */
function linesOf(group: readonly Standing[], all: readonly Standing[]): Line[] {
  const worn = (n: string) => all.filter((f) => numberOf(f.name) === n).length;
  const lines = new Map<string, Key[]>();
  // By their numbers; the others as they stand, from the left and from above.
  const order = [...group].sort(
    (a, b) =>
      Number(numberOf(a.name) ?? 0) - Number(numberOf(b.name) ?? 0) || a.x - b.x || a.y - b.y,
  );
  for (const { id, name, ails } of order) {
    const n = numberOf(name);
    // A line may end between two conditions, never inside one.
    const words = ails.map((ail) => ail.replaceAll(' ', '\u00a0')).join(', ');
    const key = { id, number: n !== null && worn(n) === 1 ? n : null, name: figureName(name) };
    lines.set(words, [...(lines.get(words) ?? []), key]);
  }
  return [...lines].map(([words, keys]) => ({ keys, words }));
}

/** How much room the lines take at most, when no line may be longer than `most`. */
function sizeOf(lines: readonly Line[], named: boolean, most: number): [number, number] {
  const parts = (text: string) => text.split(' ').map((word) => (word.length + 0.5) * LETTER);
  let [wide, rows] = [0, 0];
  for (const { keys, words } of lines) {
    const who = named ? keys.flatMap((k) => (k.number ? [NUMBER] : parts(`${k.name},`))) : [];
    let at = 0;
    rows += 1;
    for (const part of [...who, ...parts(words)]) {
      if (at > 0 && at + part > most - MARGIN) {
        [wide, rows, at] = [Math.max(wide, most - MARGIN), rows + 1, 0];
      }
      at += part;
      wide = Math.max(wide, at);
    }
  }
  return [wide + MARGIN, rows * LINE + 0.2];
}

/** A place a slip could have: where that is on each of the boards, and what is wrong with it. */
interface Place {
  readonly slip: Slip;
  readonly boxes: readonly Box[];
  readonly cost: number;
}
/** Words are taken at their widest, so a hair's breadth is no clash. */
const clash = (a: Place, b: Place): boolean =>
  a.boxes.some((box, i) => shared(box, b.boxes[i] ?? box) > 0.2);

/** Every place a group's slip could have, the best first. */
function placesOf(
  group: readonly Standing[],
  all: readonly Standing[],
  [w, hgt]: readonly [number, number],
): Place[] {
  const [xs, ys] = [group.map((f) => f.x), group.map((f) => f.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const lines = linesOf(group, all);
  const others = all.filter((f) => !group.includes(f));
  const first = standsLow((y1 + 0.5) / hgt) ? 'above' : 'below';

  // Above and below, a slip is of one size at every step.
  const along = BOARDS.map((board) => {
    const most = Math.min(WIDEST, board.wide, (board.tall * w) / hgt);
    return [true, false].map((named) => sizeOf(lines, named, most));
  });

  const weighed = (side: Side, step: number): Place | null => {
    const x = (side === 'right' ? x1 + step : side === 'left' ? x0 - step : (x0 + x1) / 2) + 0.5;
    const y = (side === 'below' ? y1 + step : side === 'above' ? y0 - step : (y0 + y1) / 2) + 0.5;
    if (x < 0 || x > w || y < 0 || y > hgt) return null;
    const points = group.length === 1 && step === 0;
    const beside = side === 'right' || side === 'left';
    // Far from its figures it would be taken for another's.
    let cost = step ** 1.5 + (side === first ? 0 : beside ? 0.5 : 0.3);
    const boxes = BOARDS.map((board, i): Box => {
      const wide = Math.min(board.wide, (board.tall * w) / hgt);
      const cell = wide / w;
      const tall = cell * hgt;
      const half = Math.max(FIGURE, cell) / 2;
      const away = half + WAY;
      const [left, top] = [x * cell, y * cell];
      const most = Math.min(WIDEST, side === 'right' ? wide - left - away : left - away);
      const [sw, sh] = (beside ? null : along[i]?.[points ? 1 : 0]) ?? sizeOf(lines, !points, most);
      // Its longest word does not go in there.
      if (beside && sw > most) cost = Infinity;
      // As `styles/board.css` lays it: along the board by its share, so it stays inside.
      const at = {
        below: [left - (x / w) * sw, top + away],
        above: [left - (x / w) * sw, top - away - sh],
        right: [left + away, top - (y / hgt) * sh],
        left: [left - away - sw, top - (y / hgt) * sh],
      } as const;
      const [bx, by] = at[side];
      const box: Box = [bx, by, bx + sw, by + sh];
      cost += 20 * Math.max(0, -bx, -by, bx + sw - wide, by + sh - tall);
      for (const f of others) {
        const [fx, fy] = [(f.x + 0.5) * cell, (f.y + 0.5) * cell];
        const hidden =
          shared(box, [fx - half, fy - half, fx + half, fy + half]) / (4 * half * half);
        if (hidden > 0.02) cost += 2 + 8 * hidden;
      }
      return box;
    });
    return { slip: { of: group, side, x: x / w, y: y / hgt, points, lines }, boxes, cost };
  };

  return (['below', 'above', 'right', 'left'] as const)
    .flatMap((side) => Array.from({ length: FAR + 1 }, (_, step) => weighed(side, step)))
    .filter((place): place is Place => place !== null && place.cost < Infinity)
    .sort((a, b) => a.cost - b.cost);
}

interface Layout {
  readonly places: readonly Place[];
  readonly cost: number;
}
/** A place for everyone. Who chooses first has the best one, so each is tried as the first. */
function layOut(choices: readonly (readonly Place[])[]): Layout {
  const all = choices.map((_, i) => i);
  let best: Layout = { places: [], cost: Infinity };
  for (const head of all) {
    const places: Place[] = [];
    let cost = 0;
    for (const i of [head, ...all.filter((other) => other !== head)]) {
      const free = choices[i]?.find((place) => !places.some((other) => clash(place, other)));
      const place = free ?? choices[i]?.[0];
      if (!place) continue;
      places.push(place);
      cost += place.cost + (free ? 0 : 100);
    }
    if (cost < best.cost) best = { places, cost };
  }
  return best;
}

export function slipsOf(all: readonly Standing[], grid: readonly [number, number]): Slip[] {
  let groups = groupsOf(all.filter((f) => f.ails.length > 0)).sort((a, b) => b.length - a.length);
  let best: Layout = { places: [], cost: Infinity };
  for (let joined = 0; groups.length > 0; joined += JOIN) {
    const choices = groups.map((group) => placesOf(group, all, grid));
    const found = layOut(choices);
    if (found.cost + joined < best.cost) best = { ...found, cost: found.cost + joined };
    // Two whose best places are one and the same may do better with one slip.
    const firsts = choices.flatMap((places) => places[0] ?? []);
    const pair = firsts.flatMap((a, i) => {
      const b = firsts.slice(i + 1).find((other) => clash(a, other));
      return b ? [[a.slip.of, b.slip.of]] : [];
    })[0];
    if (!pair) break;
    groups = [pair.flat(), ...groups.filter((group) => !pair.includes(group))];
  }
  return best.places.map((place) => place.slip);
}

/**
 * The slips as they lie on the board. `data-of` says whose every word is: while a figure is under the
 * hand it wears its conditions itself, and its words here are put away (`dm/fight-drag.ts`).
 */
export function ails(all: readonly Standing[], grid: readonly [number, number]): Html[] {
  return slipsOf(all, grid).map(({ of, side, x, y, points, lines }) => {
    const ids = of.map((f) => f.id).join(' ');
    return h`<div class="${cx('ails', side, points && 'points', of.every((f) => f.down) && 'is-down')}" data-k="ails-${ids}" data-of="${ids}" aria-hidden="true" style="--x:${x.toFixed(4)};--y:${y.toFixed(4)};--cells:${grid[0]}">${lines.map(
      ({ keys, words }) =>
        h`<p data-of="${keys.map((k) => k.id).join(' ')}">${
          points
            ? ''
            : keys.map((k, i) =>
                k.number
                  ? h`<b data-of="${k.id}">${k.number}</b> `
                  : h`<strong data-of="${k.id}">${k.name}${i < keys.length - 1 ? ',' : ':'}</strong> `,
              )
        }${words}</p>`,
    )}</div>`;
  });
}
