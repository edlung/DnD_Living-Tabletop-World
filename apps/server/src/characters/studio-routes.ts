import { createHash } from 'node:crypto';
import { hasHeroAuthor, writeHeroManuscript } from '@ltw/ai';
import {
  campaignIdSchema,
  entityIdSchema,
  manuscriptInputSchema,
  type HeroStudioAvailability,
  type HeroStudioReply,
} from '@ltw/contracts';
import { campaignRole, type WorldState } from '@ltw/domain';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import type { AssetContentStore } from '../assets/content-store.ts';
import { sendError } from '../http/errors.ts';
import { authenticate, expensive, parseInput, withPerspective } from '../http/request-context.ts';
import type { AiRouteDependencies } from '../http/routes/ai-routes.ts';
import type { PortraitArtist } from '../images/hero-portrait.ts';
import type { StudioStore } from './studio-store.ts';

export interface HeroStudio {
  store: StudioStore;
  artist?: PortraitArtist;
}
const path = z.object({ campaignId: campaignIdSchema });
const generation = path.extend({ kind: z.enum(['words', 'portrait']) });
const portrait = path.extend({ id: z.uuid() });
const bound = path.extend({ entityId: entityIdSchema });
const query = z.object({ perspective: z.string() }).strict();
const body = z
  .object({ requestId: z.uuid(), creationId: z.uuid(), input: manuscriptInputSchema })
  .strict();
export const studioDigest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const lighthouseStudio = (state: WorldState) =>
  state.campaign?.adventure === 'lighthouse' ||
  state.campaign?.name === 'Маяк Между Ветрами' ||
  state.campaign?.name === 'lighthouse';

export function registerStudioRoutes(
  app: FastifyInstance,
  deps: AiRouteDependencies & { studio: HeroStudio; assets: { contents: AssetContentStore } },
) {
  const { store, artist } = deps.studio;
  const member = async (req: FastifyRequest, reply: FastifyReply, campaign: string) => {
    const actor = await authenticate(req, reply, deps);
    if (!actor) return null;
    const state = (await deps.engine.load(campaign))?.state;
    const role = campaignRole(state ?? null, actor);
    if (!state || !lighthouseStudio(state) || (role !== 'DM' && role !== 'PLAYER')) {
      sendError(reply, req, 'NOT_FOUND');
      return null;
    }
    return { state, actor };
  };
  const availability = (state: WorldState): HeroStudioAvailability => ({
    portrait: Boolean(artist),
    words: !hasHeroAuthor(deps.ai)
      ? 'unconfigured'
      : state.activeSessionId
        ? 'available'
        : 'no-session',
  });
  const prefix = '/campaigns/:campaignId/characters/studio';
  app.get(prefix, async (req, reply) => {
    const p = parseInput(path, req.params, req, reply);
    if (!p) return reply;
    const seat = await member(req, reply, p.campaignId);
    return seat
      ? reply.header('Cache-Control', 'private, no-store').send(availability(seat.state))
      : reply;
  });
  app.post(
    prefix + '/:kind',
    expensive(async (req, reply) => {
      const p = parseInput(generation, req.params, req, reply);
      if (!p) return reply;
      const seat = await member(req, reply, p.campaignId);
      if (!seat) return reply;
      const b = parseInput(body, req.body, req, reply);
      if (!b) return reply;
      const key = { campaign: p.campaignId, actor: seat.actor.actorId, id: b.requestId };
      const digest = studioDigest(b.input);
      const entry = {
        ...key,
        draft: b.creationId,
        kind: p.kind,
        digest,
        result: null,
        hash: null,
        created: Date.now(),
      };
      if (!(await store.claim(entry))) {
        const old = await store.get(key);
        if (!old || old.kind !== p.kind || old.draft !== b.creationId || old.digest !== digest)
          return sendError(reply, req, 'CONFLICT');
        const result = old.result ?? {
          status: Date.now() - old.created > 240_000 ? 'failed' : 'working',
        };
        return reply.code(result.status === 'working' ? 202 : 200).send(result);
      }
      let result: HeroStudioReply = { status: 'unavailable' };
      let hash: string | undefined;
      try {
        if (p.kind === 'words' && seat.state.activeSessionId && hasHeroAuthor(deps.ai)) {
          const words = await writeHeroManuscript(
            deps.ai,
            {
              campaignId: key.campaign,
              actorId: key.actor,
              sessionId: seat.state.activeSessionId,
              language: seat.state.campaign?.language ?? 'ru',
            },
            b.input,
          );
          result = words ? { status: 'words', words } : { status: 'failed' };
        } else if (p.kind === 'portrait' && artist) {
          const picture = await artist(key.campaign, key.id, b.input);
          if (typeof picture === 'string') result = { status: picture };
          else {
            hash = await deps.assets.contents.put(key.campaign, {
              bytes: picture.bytes,
              mediaType: 'image/webp',
            });
            result = { status: 'portrait', portraitId: key.id };
          }
        }
      } catch {
        result = { status: 'failed' };
      }
      await store.finish(key, result, hash);
      return reply.header('Cache-Control', 'private, no-store').send(result);
    }),
  );
  const sendImage = async (
    req: FastifyRequest,
    reply: FastifyReply,
    campaign: string,
    hash: string | null,
  ) => {
    const content = hash && (await deps.assets.contents.get(campaign, hash));
    return content
      ? reply
          .header('Cache-Control', 'private, no-store')
          .type('image/webp')
          .send(Buffer.from(content.bytes))
      : sendError(reply, req, 'NOT_FOUND');
  };
  app.get(prefix + '/portraits/:id', async (req, reply) => {
    const p = parseInput(portrait, req.params, req, reply);
    if (!p) return reply;
    const seat = await member(req, reply, p.campaignId);
    if (!seat) return reply;
    const entry = await store.get({ campaign: p.campaignId, actor: seat.actor.actorId, id: p.id });
    return sendImage(req, reply, p.campaignId, entry?.kind === 'portrait' ? entry.hash : null);
  });
  app.get('/campaigns/:campaignId/entities/:entityId/studio-portrait', async (req, reply) => {
    const ready = await withPerspective(req, reply, deps, { params: bound, query });
    if (!ready) return reply;
    const { context, params } = ready;
    if (
      context.perspective.kind !== 'DM' &&
      !(
        context.perspective.kind === 'CHARACTER' && context.perspective.holderId === params.entityId
      )
    )
      return sendError(reply, req, 'NOT_FOUND');
    return sendImage(
      req,
      reply,
      params.campaignId,
      await store.portrait(params.campaignId, params.entityId),
    );
  });
}
