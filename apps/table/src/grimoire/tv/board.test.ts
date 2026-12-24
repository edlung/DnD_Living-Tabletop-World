import { describe, expect, it } from 'vitest';

import type { Encounter } from '../../data.ts';
import type { Fighter } from '../../link.ts';
import { look, onGlass } from '../world/camera.ts';
import type { Eye } from '../world/pieces.ts';
import type { Vec3 } from '../world/vec.ts';
import { boardOf, eyeAmong, eyeOver } from './board.ts';

const board = (width: number, height: number) =>
  boardOf({ battlefield: { width, height } } as unknown as Encounter);
const at = (id: string, x: number, y: number, hp: number | null = 5): Fighter =>
  ({ id, name: id, side: 'party', x, y, hp }) as unknown as Fighter;
/** How steep the eye looks down: height over distance. */
const steep = ({ eye, at: to }: { eye: readonly number[]; at: readonly number[] }) =>
  (eye[1] ?? 0) / ((eye[2] ?? 0) - (to[2] ?? 0));

describe('the board of a fight', () => {
  it('lies whole on the table, long or square', () => {
    for (const [cols, rows] of [
      [24, 5],
      [10, 10],
      [6, 18],
    ] as const) {
      const b = board(cols, rows);
      expect(b.cols * b.unit).toBeLessThanOrEqual(15.001);
      expect(b.rows * b.unit).toBeLessThanOrEqual(9.401);
      const [first, last] = [b.at(0, 0), b.at(cols - 1, rows - 1)];
      expect(first[0] + last[0]).toBeCloseTo(0);
    }
  });

  it('is looked at more from above when it is long and narrow', () => {
    const long = eyeOver(board(24, 5), [at('a', 0, 2), at('b', 23, 2)]);
    const square = eyeOver(board(10, 10), [at('a', 0, 0), at('b', 9, 9)]);
    expect(steep(long)).toBeGreaterThan(steep(square));
  });

  it('comes nearer when those who stand are near one another', () => {
    const b = board(20, 14);
    const far = eyeOver(b, [at('a', 0, 0), at('b', 19, 13)]);
    const near = eyeOver(b, [at('a', 9, 6), at('b', 11, 7), at('c', 0, 0, 0)]);
    expect(near.eye[1]).toBeLessThan(far.eye[1]);
  });

  it('keeps heads out from under the cards of the turns, and feet from under the slip', () => {
    const b = board(10, 8);
    // Where on the glass a point of the table lies, from the top: 0 to 1.
    const seen = (eye: Eye, p: Vec3) => onGlass(look(eye.eye, eye.at, eye.fov, 16 / 9), p)[1];
    for (const rows of [
      [0, 1, 2],
      [1, 2, 3, 4, 5],
      [1, 2, 3],
    ]) {
      const eye = eyeOver(
        b,
        rows.map((y) => at(String(y), 1, y)),
      );
      const [head, feet] = [b.at(1, rows[0] ?? 0), b.at(1, rows.at(-1) ?? 0)];
      expect(seen(eye, [head[0], head[1] + 1.9 * b.unit * 0.84, head[2]])).toBeGreaterThan(0.1);
      expect(seen(eye, feet)).toBeLessThan(0.86);
    }
  });

  it('goes down among two figures, and stays above when they are far apart', () => {
    const b = board(20, 14);
    const all = [at('a', 9, 6), at('b', 10, 6), at('c', 0, 13), at('d', 19, 0)];
    expect(eyeAmong(b, all, ['a', 'b'])).not.toBeNull();
    expect(eyeAmong(b, all, ['c', 'd'])).toBeNull();
    expect(eyeAmong(b, all, ['nobody'])).toBeNull();
  });
});
