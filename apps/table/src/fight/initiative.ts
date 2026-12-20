import type { Sheet } from '../data.ts';
import { athleteEdge } from '../player/subclass.ts';
import type { RollSpec } from '../roll.ts';
import { initiative } from '../sheet.ts';

/** The book and the card use the same initiative, including when a hero joins mid-fight. */
export function initiativeRoll(source: Sheet | number): RollSpec {
  const hero = typeof source === 'number' ? null : source;
  const edge =
    hero &&
    (athleteEdge(hero, 'Инициатива') ||
      hero.classes.some((c) => c.classId === 'barbarian' && c.level >= 7));
  return {
    label: 'Инициатива',
    dice: [{ sides: 20, count: 1 }],
    modifier: typeof source === 'number' ? source : initiative(source),
    mode: edge ? 'advantage' : null,
  };
}
