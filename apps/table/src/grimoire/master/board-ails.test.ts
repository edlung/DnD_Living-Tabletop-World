import { describe, expect, it } from 'vitest';

import { slipsOf, type Slip, type Standing } from './board-ails.ts';

const GRID = [14, 12] as const;
const at = (name: string, x: number, y: number, ...ails: string[]): Standing => ({
  ...{ id: name, name, x, y, ails },
  down: false,
});
/** A slip as it reads: where it lies, then who and what line by line. */
const read = ({ side, points, lines }: Slip): string =>
  `${side}: ${lines
    .map(
      ({ keys, words }) =>
        `${points ? '' : `${keys.map((k) => k.number ?? k.name).join('+')} `}${words}`,
    )
    .join(' | ')}`.replaceAll('\u00a0', ' ');
const said = (all: readonly Standing[], grid: readonly [number, number] = GRID): string[] =>
  slipsOf(all, grid).map(read);

describe('what ails the figures of the board', () => {
  it('points at a figure that stands alone, over its head at the foot of the board', () => {
    expect(said([at('Тележка 1', 6, 3, 'Отравлен')])).toEqual(['below: Отравлен']);
    expect(said([at('Тележка 1', 6, 11, 'Отравлен')])).toEqual(['above: Отравлен']);
  });

  it('writes one slip for those who stand together, by the numbers they wear', () => {
    const carts = (dx: number, dy: number, ...ails: string[]) =>
      [3, 1, 2].map((n) => at(`Тележка ${String(n)}`, 5 + n * dx, 2 + n * dy, ...ails));
    expect(said(carts(1, 0, 'Отравлен'))).toEqual(['below: 1+2+3 Отравлен']);
    expect(said(carts(0, 1, 'Отравлен', 'Сбит с ног'))).toEqual([
      'below: 1+2+3 Отравлен, Сбит с ног',
    ]);
    // One blow reaches over an empty square; two blows are two slips.
    expect(said(carts(2, 0, 'Отравлен'))).toHaveLength(1);
    expect(
      said([at('Тележка 1', 4, 5, 'Отравлен'), at('Тележка 2', 6, 5, 'Испуган')]),
    ).toHaveLength(2);
  });

  it('names heroes as they stand from the left, each kind of trouble in its own line', () => {
    expect(
      said([
        at('Мика Переплёт', 6, 4, 'Испуган'),
        at('Финн Меднолист', 5, 4, 'Отравлен'),
        at('Ася Вереск', 4, 4, 'Отравлен'),
      ]),
    ).toEqual(['below: Ася+Финн Отравлен | Мика Испуган']);
  });

  it('calls a figure by name when another wears the same number', () => {
    expect(
      said([
        at('Волк 1', 5, 4, 'Отравлен'),
        at('Гоблин 1', 6, 4, 'Отравлен'),
        at('Гоблин 2', 7, 4, 'Отравлен'),
      ]),
    ).toEqual(['below: Волк 1+Гоблин 1+2 Отравлен']);
  });

  it('lies where nobody stands', () => {
    const marked = at('Ася Вереск', 6, 4, 'Отравлен');
    expect(said([marked, at('Крыса 1', 6, 5)])).toEqual(['above: Отравлен']);
    expect(said([marked, at('Крыса 1', 6, 5), at('Крыса 2', 6, 3)])).toEqual(['right: Отравлен']);
    // Ringed on every side it is written beyond the ring, and says whose it is.
    const ring = [-1, 0, 1].flatMap((dx) =>
      [-1, 0, 1]
        .filter((dy) => dx || dy)
        .map((dy) => at(`Крыса ${String(dx * 3 + dy + 5)}`, 6 + dx, 4 + dy)),
    );
    expect(said([marked, ...ring])).toEqual(['below: Ася Отравлен']);
    expect(slipsOf([marked, ...ring], GRID)[0]?.y).toBeCloseTo(5.5 / 12);
  });

  it('leaves no condition out and no figure unnamed, however many there are', () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      at(
        `Крыса ${String(i + 1)}`,
        (i * 5) % 22,
        i % 5,
        ...['Сбит с ног', 'Испуган', 'Отравлен'].slice(i % 3),
      ),
    );
    const slips = slipsOf(many, [22, 5]);
    expect(slips.flatMap((slip) => slip.of.map((f) => f.id)).sort()).toEqual(
      many.map((f) => f.id).sort(),
    );
    for (const { of, lines, x, y } of slips) {
      expect(lines.flatMap((line) => line.keys)).toHaveLength(of.length);
      for (const share of [x, y]) expect(share > 0 && share < 1).toBe(true);
    }
    expect(slipsOf([at('Ася', 1, 1)], GRID)).toEqual([]);
  });
});
