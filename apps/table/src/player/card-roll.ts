import type { Sheet } from '../data.ts';
import { CONDITIONS } from '../fight/conditions.ts';
import { initiativeRoll } from '../fight/initiative.ts';
import { parse, type RollSpec } from '../roll.ts';
import {
  unableToAttack,
  d20Penalty,
  failedSave,
  marked,
  rollMode,
  type Mode,
  type RollKind,
} from './ailments.ts';
import type { Kept } from './hero-state.ts';
import { athleteEdge } from './subclass.ts';

/** Resolve the same button whether the player pressed it or the DM asked for its roll. */
export function cardRoll(
  data: DOMStringMap,
  sheet: Sheet,
  kept: Kept,
  chosen: Mode,
): RollSpec | string {
  if (unableToAttack(kept) && (data['combat'] !== undefined || data['label']?.endsWith(': атака')))
    return kept.hp === 0 ? 'Герой без сознания и не атакует.' : 'Герой недееспособен и не атакует.';
  const isInitiative = data['label'] === 'Инициатива';
  const roll = isInitiative
    ? initiativeRoll(sheet)
    : parse(data['formula'] ?? '1к20', data['label'] ?? 'Бросок');
  if (!data['d20']) return roll;
  const save = data['save'];
  const failed = failedSave(kept, save);
  if (failed) return `${roll.label} — автоматический провал (${CONDITIONS[failed].name}).`;

  let kind: RollKind = 'other';
  if (save === 'dex') kind = 'dex-save';
  else if (data['check']) kind = 'check';
  else if (/: атака$/.test(roll.label)) kind = 'attack';
  const dangerSense =
    kind === 'dex-save' &&
    sheet.classes.some((c) => c.classId === 'barbarian' && c.level >= 2) &&
    !marked(kept).some((id) => CONDITIONS[id].incapacitated);
  const edge = isInitiative
    ? roll.mode === 'advantage'
    : dangerSense || athleteEdge(sheet, roll.label);
  return {
    ...roll,
    modifier: roll.modifier + d20Penalty(kept),
    mode: rollMode(kept, kind, chosen, edge).mode,
  };
}
