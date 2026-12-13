import { z } from 'zod';
import { actorIdSchema, entityIdSchema } from '../kernel/identifiers.ts';

const d6 = z.number().int().min(1).max(6);
export const abilityDiceSchema = z.tuple([d6, d6, d6, d6]);
export type AbilityDice = z.infer<typeof abilityDiceSchema>;
/** The last character this person created, or null for their first set at this table. */
const set = entityIdSchema.nullable();
const index = z.number().int().min(0).max(5);

/** The player's current set in this campaign. Each row stays in its original throwing order. */
export interface CharacterAbilityRolls {
  readonly set: string | null;
  readonly rolls: readonly AbilityDice[];
}
export const abilityThrowRequestSchema = z
  .object({ set, index, publicRoll: z.literal(true).optional() })
  .strict();
export const rollCharacterAbilityCommandSchema = abilityThrowRequestSchema.extend({
  type: z.literal('RollCharacterAbility'),
});
export const characterAbilityRolledPayloadSchema = abilityThrowRequestSchema.extend({
  faces: abilityDiceSchema,
  seatedActor: actorIdSchema.nullable(),
});
/** One slot per ability in ABILITIES order; an unassigned slot can be previewed. */
export const abilityAllocationSchema = z
  .object({ set, slots: z.array(index.nullable()).length(6) })
  .strict();

/** If several dice show the minimum, discard exactly the first of them. */
export function countAbilityDice(faces: AbilityDice) {
  const lowest = Math.min(...faces);
  return {
    dropped: faces.indexOf(lowest),
    total: faces.reduce((sum, face) => sum + face, 0) - lowest,
  };
}
