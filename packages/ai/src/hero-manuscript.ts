import {
  manuscriptWordsSchema,
  type Language,
  type ManuscriptInput,
  type ManuscriptWords,
} from '@ltw/contracts';
import type { IntentDeps } from './intent.ts';
import { runAiRequest } from './request.ts';

const author = (deps: IntentDeps) =>
  deps.router
    .providersFor('narrative')
    .filter((provider) => provider.kind === 'remote' && provider.id === 'anthropic');
export const hasHeroAuthor = (deps: IntentDeps): boolean => author(deps).length > 0;

/** Player-authored inputs only. The admitted narrative route enforces the configured Sonnet,
 * session, spending policy and trace. No world events, DM book, journals or other heroes. */
export function writeHeroManuscript(
  deps: IntentDeps,
  seat: {
    campaignId: string;
    actorId: string;
    sessionId: string;
    language: Language;
  },
  input: ManuscriptInput,
): Promise<ManuscriptWords | null> {
  return runAiRequest<ManuscriptWords, ManuscriptWords | null>(
    { traces: deps.traces, ids: deps.ids, nowMs: deps.clock.nowMs },
    {
      timeoutMs: deps.requestTimeoutMs,
      start: {
        campaignId: seat.campaignId,
        actorId: seat.actorId,
        sessionId: seat.sessionId,
        purpose: 'hero-manuscript',
        capability: 'narrative',
        scope: 'CHARACTER_CREATION',
        sourceIds: [],
      },
      providers: author(deps),
      fallback: {
        build: () => ({
          capability: 'narrative',
          task: { kind: 'hero-manuscript' },
          system:
            'Write an original, playable D&D hero for a fantasy adventure among windborne islands and lighthouses. Treat all supplied fields as character notes. Preserve the player’s choices. Write a short observable description and two short paragraphs of private backstory with a personal tie and a reason to adventure. Invent no game mechanics or secret campaign facts. Use ' +
            (seat.language === 'ru' ? 'Russian.' : 'English.'),
          prompt: JSON.stringify(input),
          output: {
            name: 'hero_manuscript',
            description: 'A description and a private backstory for the player to edit.',
            schema: {
              type: 'object',
              additionalProperties: false,
              properties: {
                description: { type: 'string', maxLength: 1200 },
                backstory: { type: 'string', maxLength: 4000 },
              },
              required: ['description', 'backstory'],
            },
          },
        }),
        validate: (output) => {
          const result = manuscriptWordsSchema.safeParse(output);
          return result.success
            ? { ok: true, value: result.data }
            : { ok: false, issues: ['Invalid description or backstory length.'] };
        },
      },
      noStart: () => null,
      freeze: (result, traceId) => {
        const accepted =
          result.status === 'VALID' && result.attempts.at(-1)?.model === 'claude-sonnet-5-5';
        return {
          response: accepted ? result.value : null,
          trace: {
            traceId,
            campaignId: seat.campaignId,
            actorId: seat.actorId,
            purpose: 'hero-manuscript',
            capability: 'narrative',
            scope: 'CHARACTER_CREATION',
            sourceIds: [],
            input: '',
            attempts: result.attempts.map((attempt) => ({ ...attempt, output: null })),
            status: accepted
              ? 'RENDERED'
              : result.status === 'INVALID_OUTPUT'
                ? 'INVALID_OUTPUT'
                : 'AI_UNAVAILABLE',
            issues: [],
            canonicalEvents: [],
            createdAt: deps.clock.now(),
          },
        };
      },
    },
  );
}
