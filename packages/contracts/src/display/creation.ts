import { z } from 'zod';
import { entityIdSchema } from '../kernel/identifiers.ts';
import { srdIdSchema } from '../srd/catalog.ts';
import {
  ABILITIES,
  CLASS_IDS,
  SKILL_IDS,
  type Ability,
  type Skill,
} from '../rules/character-sheet.ts';
import { ABILITY_METHODS, characterChoicesSchema } from '../rules/character-choices.ts';
import type { AbilityDice } from '../rules/ability-rolls.ts';

export const creationCastSchema = z
  .object({
    seatId: entityIdSchema,
    mode: z.enum(['rolls', 'whole']),
  })
  .strict();
export type CreationCast = z.infer<typeof creationCastSchema>;
export const CREATION_STEPS = [
  'Class',
  'Origin',
  'Abilities',
  'Skills',
  'Equipment',
  'Spells',
  'Name and make',
] as const;
const index = z.number().int().min(0).max(5);
const scores = z.record(z.enum(ABILITIES), z.number().int().min(3).max(18));
const gear = z.enum(['A', 'B', 'C']);

/** Only choices intended for presentation. Rolled scores are references to the recorded dice. */
export const creationPageSchema = z
  .object({
    step: z
      .number()
      .int()
      .min(0)
      .max(CREATION_STEPS.length - 1),
    name: z.string().trim().max(120),
    classId: z.enum(CLASS_IDS).nullable(),
    speciesId: srdIdSchema.nullable(),
    backgroundId: srdIdSchema.nullable(),
    method: z.enum(ABILITY_METHODS),
    slots: z.array(index.nullable()).length(6).optional(),
    base: scores.optional(),
    skills: z.array(z.enum(SKILL_IDS)).max(SKILL_IDS.length),
    details: characterChoicesSchema
      .pick({
        speciesOption: true,
        originFeat: true,
        languages: true,
        expertise: true,
        tools: true,
        order: true,
        weaponMasteries: true,
        fightingStyle: true,
        invocations: true,
      })
      .partial()
      .optional(),
    equipment: z
      .object({
        classOption: gear.optional(),
        backgroundOption: gear.optional(),
        picks: z.array(srdIdSchema).max(32),
      })
      .strict(),
    spells: z.array(srdIdSchema).max(48),
  })
  .strict();
export type CreationPage = z.infer<typeof creationPageSchema>;
export const creationPageRequestSchema = z
  .object({
    revision: z.number().int().positive(),
    writer: z.uuid(),
    serial: z.number().int().positive(),
    page: creationPageSchema.nullable(),
  })
  .strict();
export type CreationPageRequest = z.infer<typeof creationPageRequestSchema>;
export interface ShownCreationPage {
  step: number;
  name: string;
  className: string | null;
  species: string | null;
  background: string | null;
  method: CreationPage['method'];
  scores: Partial<Record<Ability, number>>;
  totals: number[];
  skills: Skill[];
  languages: string[];
  lineage: string | null;
  originFeat: string | null;
  expertise: Skill[];
  training: string[];
  order: string | null;
  equipment: string[];
  spells: string[];
}
export interface ShownAbilityThrow {
  id: string;
  index: number;
  faces: AbilityDice;
}
export interface CreationShow {
  mode: CreationCast['mode'];
  seatName: string;
  rolls: ShownAbilityThrow[];
  page: ShownCreationPage | null;
  done: boolean;
  heroName: string | null;
  finalStats: { scores: Record<Ability, number>; hp: number } | null;
}
