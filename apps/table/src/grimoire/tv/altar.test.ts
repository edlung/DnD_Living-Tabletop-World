import { afterAll, describe, expect, it, vi } from 'vitest';

import type { TvView } from '../../link.ts';
import type { Look } from '../look.ts';
import type { Panel } from '../world/pieces.ts';

// The dress of the table looks for its pictures beside the page.
vi.stubGlobal('document', { baseURI: 'http://localhost/' });
const { altarpiece } = await import('./altar.ts');
const { TRIPTYCH } = await import('../look.ts');
const { NOTHING } = await import('./setting.ts');
afterAll(() => {
  vi.unstubAllGlobals();
});

const look = {
  cover: () => 'cover.webp',
  openings: () => TRIPTYCH.holes,
  wings: () => ['l.webp', 'r.webp'],
  piece: (name: string) => `${name}.webp`,
  thing: () => 't.webp',
} as unknown as Look;
const panels = (view: TvView, near: string | null): Map<string, Panel> => {
  const memory = { ...NOTHING, painting: 'mill.webp', found: 'umbrella.webp', near };
  const all = altarpiece(look, view, memory).filter((p): p is Panel => p.kind === 'panel');
  return new Map(all.map((p) => [p.k, p]));
};

describe('the middle of the altarpiece', () => {
  it('holds a thing whole, before the place it was found in', () => {
    const middle = panels({ kind: 'item', item: 'umbrella' }, 'umbrella.webp').get('middle');
    expect(middle).toMatchObject({ art: 'umbrella.webp', behind: 'mill.webp' });
    const [low, high] = middle?.whole ?? [0, 1];
    expect(low).toBeGreaterThan(0);
    expect(high).toBeLessThan(0.9);
    expect(high - low).toBeGreaterThan(0.75);
  });

  it('is filled by the painting of a place, and the wing keeps the thing as it did', () => {
    const shown = panels({ kind: 'scene', place: 'mill' }, 'umbrella.webp');
    expect(shown.get('middle')).toMatchObject({ art: 'mill.webp' });
    expect(shown.get('middle')?.whole).toBeUndefined();
    expect(shown.get('right')).toMatchObject({ art: 'umbrella.webp' });
    expect(shown.get('right')?.whole).toBeUndefined();
  });
});
