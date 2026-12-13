import { z } from 'zod';
import { BACKSTORY_CHARS } from '../session/notes.ts';

/** A player's words about a new hero. Only appearance goes to the portrait artist. */
export const manuscriptInputSchema = z
  .object({
    name: z.string().trim().max(120),
    species: z.string().trim().max(120),
    vocation: z.string().trim().max(120),
    origin: z.string().trim().max(160),
    appearance: z.string().trim().max(1000),
    idea: z.string().trim().max(1000),
  })
  .strict();
export type ManuscriptInput = z.infer<typeof manuscriptInputSchema>;
export const manuscriptWordsSchema = z
  .object({
    description: z.string().trim().min(1).max(1200),
    backstory: z.string().trim().min(1).max(BACKSTORY_CHARS),
  })
  .strict();
export type ManuscriptWords = z.infer<typeof manuscriptWordsSchema>;
export interface HeroStudioAvailability {
  readonly portrait: boolean;
  readonly words: 'available' | 'no-session' | 'unconfigured';
}
export type HeroStudioReply =
  | { readonly status: 'portrait'; readonly portraitId: string }
  | { readonly status: 'words'; readonly words: ManuscriptWords }
  | { readonly status: 'working' | 'unavailable' | 'failed' | 'budget' };

/** The edition the player chose on the final page. Generator prompts never enter the world. */
export const heroEditionSchema = z
  .object({
    creationId: z.uuid(),
    portraitId: z.uuid().optional(),
    description: z.string().trim().max(1200),
    backstory: z.string().trim().max(BACKSTORY_CHARS),
  })
  .strict();
export type HeroEdition = z.infer<typeof heroEditionSchema>;
