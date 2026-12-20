import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { Campaign, Encounter, Hero } from '../../apps/table/src/data.ts';
import { recounted } from '../../apps/table/src/fight-recount.ts';
import { withClass } from '../../apps/table/src/hero-class.ts';
import { buildBook } from './book.ts';
import { libraryBooks } from './sources.ts';

/**
 * Offline Stage 1760: the count run again on the device over the pack's sized foes gives the pack's
 * own fights back for the book's heroes, and other numbers for heroes of other classes.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));

async function lighthouse(): Promise<Campaign> {
  const spec = (await libraryBooks(root)).find((book) => book.id === 'lighthouse');
  if (!spec) throw new Error('no lighthouse');
  return (await buildBook(root, spec, { encode: false })).book as unknown as Campaign;
}

const hp = (fight: Encounter) =>
  Object.values(fight.foes).reduce((sum, foe) => sum + foe.statBlock.hitPoints.max, 0);

describe('a fight counted again for the table', () => {
  it('gives the pack’s fights back for the book’s own heroes', async () => {
    const book = await lighthouse();
    const again = recounted(book.encounters, book.heroes);
    book.encounters.forEach((fight, i) => {
      const twin = again[i];
      if (!fight.gauge || !twin?.gauge) return;
      expect(Math.abs(hp(twin) - hp(fight)) / hp(fight), fight.key).toBeLessThan(0.15);
      expect(Math.abs(twin.gauge.loss - fight.gauge.loss), fight.key).toBeLessThanOrEqual(6);
      expect(twin.gauge.recounted).toBe(true);
    });
  });

  it('sizes the foes for heroes of other classes', async () => {
    const book = await lighthouse();
    // Every hero a Wizard of the study: a party with less to strike with and to endure.
    const wizards: Hero[] = book.heroes.map((hero) => withClass(book, hero, 'wizard-scholar'));
    const fight = book.encounters.find((f) => f.gauge && Object.keys(f.foes).length);
    if (!fight) throw new Error('no counted fight');
    const again = recounted([fight], wizards)[0];
    expect(again && hp(again)).not.toBe(hp(fight));
    expect(again?.gauge?.loss).toBeGreaterThan(20);
    expect(again?.gauge?.loss).toBeLessThan(45);
  });
});
