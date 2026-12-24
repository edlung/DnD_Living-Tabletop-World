import { describe, expect, it } from 'vitest';
import { FAR, folded } from './fold.ts';

const [LEFT, RIGHT] = [0.22, 0.78];
const at = (x: number) => folded(x, LEFT, RIGHT);

describe('the altarpiece stands folded', () => {
  it('the middle is straight, the wings come towards the table', () => {
    expect(at(0.5).at).toEqual([0, 0, FAR]);
    expect(at(0).at[2]).toBeGreaterThan(FAR + 1);
    expect(at(1).at[2]).toBeCloseTo(at(0).at[2]);
    expect(at(1).at[0]).toBeCloseTo(-at(0).at[0]);
  });

  it('is not torn at its hinges', () => {
    for (const hinge of [LEFT, RIGHT]) {
      const [a, b] = [at(hinge - 1e-6).at, at(hinge + 1e-6).at];
      a.forEach((x, i) => {
        expect(x).toBeCloseTo(b[i] ?? 0, 3);
      });
    }
  });

  it('each wing looks at the table, across its own width', () => {
    for (const x of [0.1, 0.5, 0.9]) {
      const { along, out } = at(x);
      expect(along[0] * out[0] + along[2] * out[2]).toBeCloseTo(0);
      expect(out[2]).toBeGreaterThan(0.8);
    }
    expect(at(0.1).out[0]).toBeGreaterThan(0);
    expect(at(0.9).out[0]).toBeLessThan(0);
  });
});
