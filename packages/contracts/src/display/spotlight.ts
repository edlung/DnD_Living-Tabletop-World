import { z } from 'zod';
import { entityIdSchema } from '../kernel/identifiers.ts';
import type { CombatAction } from '../combat/commands.ts';
import type { RollEntry } from '../dice/rolls.ts';
import type { EntityRef } from '../knowledge/views.ts';

export const directorSelectionSchema = z
  .object({
    seatId: entityIdSchema,
    mode: z.enum(['play', 'whole', 'rolls']),
  })
  .strict();
export type DirectorSelection = z.infer<typeof directorSelectionSchema>;
export const directScreenSchema = z
  .object({
    director: directorSelectionSchema.nullable(),
    revision: z.number().int().nonnegative(),
  })
  .strict();

export const spotlightGestureSchema = z
  .object({
    revision: z.number().int().positive(),
    characterId: entityIdSchema,
    targetId: entityIdSchema,
    kind: z.enum(['inspect', 'talk']),
  })
  .strict();
export type SpotlightGesture = z.infer<typeof spotlightGestureSchema>;

export type SpotlightActionKind =
  | 'inspect'
  | 'talk'
  | 'evidence'
  | 'travel'
  | 'take'
  | 'give'
  | 'drop'
  | 'use'
  | 'equip'
  | 'unequip'
  | 'move'
  | 'attack'
  | 'spell'
  | 'feature'
  | 'save'
  | 'death-save'
  | 'turn-end'
  | CombatAction;

export interface SpotlightAction {
  readonly kind: SpotlightActionKind;
  readonly target: string | null;
}

export interface PlaySpotlight {
  readonly hero: EntityRef;
  readonly characterIds: readonly string[];
  readonly action: SpotlightAction | null;
  readonly rolls: readonly RollEntry[];
}
