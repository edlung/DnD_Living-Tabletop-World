import type { EncounterView } from '@ltw/contracts';
import { footprint } from '../combat/board/footprint.ts';

/** A public overhead view keeps all visible figures, nameplates and a little surrounding terrain in shot. */
export function battleFrame(encounter: EncounterView) {
  const squares = encounter.combatants.flatMap((c) => footprint(c));
  if (!squares.length) return null;
  const xs = squares.map((p) => p.x);
  const ys = squares.map((p) => p.y);
  const left = Math.max(0, Math.min(...xs) - 2);
  const right = Math.min(encounter.battlefield.width - 1, Math.max(...xs) + 2);
  const top = Math.max(0, Math.min(...ys) - 1);
  const bottom = Math.min(encounter.battlefield.height - 1, Math.max(...ys) + 1);
  return {
    grid: { width: right - left + 1, height: bottom - top + 1 },
    centre: { x: (right + left) / 2, y: (bottom + top) / 2 },
  };
}
