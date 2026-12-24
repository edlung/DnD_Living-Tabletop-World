import type { Encounter, Hero } from './data.ts';
import { balanced, type HeroLike, type Stats } from './fight/balance.ts';

/**
 * A book's fights counted again for the table's own heroes (offline Stage 1760, ADR 0104): the
 * pack counted each fight for the heroes the book wrote; when the DM gives a hero another class
 * (offline Stage 1680), the same count runs here for the heroes at the table, at the fight's own
 * level and of its own kind, over the foes as the pack sized them. The count is the pack's own
 * code (`fight/balance.ts`), moved into the client; a fight the pack did not count stays as it is.
 * `lift`: so many levels higher, for heroes who came from another story (ADR 0122).
 */
export function recounted(
  encounters: readonly Encounter[],
  heroes: readonly Hero[],
  lift = 0,
): Encounter[] {
  return encounters.map((fight) => {
    const gauge = fight.gauge;
    const keys = Object.keys(fight.foes);
    if (!gauge || !keys.length || !heroes.length) return fight;
    const stats = Object.fromEntries(
      keys.map((key) => [key, fight.foes[key]?.statBlock as unknown as Stats]),
    );
    const made = balanced(
      heroes as unknown as HeroLike[],
      Math.min(20, gauge.level + lift),
      stats,
      gauge.kind,
      gauge.aim,
    );
    return {
      ...fight,
      gauge: { ...made.gauge, recounted: true, ...(gauge.aim ? { aim: gauge.aim } : {}) },
      foes: Object.fromEntries(
        keys.flatMap((key) => {
          const foe = fight.foes[key];
          const block = made.foes[key];
          return foe
            ? [[key, block ? { ...foe, statBlock: block as unknown as typeof foe.statBlock } : foe]]
            : [];
        }),
      ),
    };
  });
}

/** Whether the table's heroes differ from the book's: a class the DM chose, a hero of the table's own. */
export const tableDiffers = (heroes: readonly Hero[]): boolean =>
  heroes.some((hero) => hero.bookClass !== undefined || hero.own !== undefined);
