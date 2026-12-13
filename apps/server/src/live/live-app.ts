import type { FastifyInstance } from 'fastify';

import {
  buildApp,
  credentialHeaderOf,
  memoryChat,
  memoryNotes,
  memoryMarks,
  memoryHandouts,
  memoryAgreement,
  memoryEnding,
  memoryEnvelopes,
  memoryReflections,
  memoryTable,
  type AppDependencies,
} from '../http/app.ts';
import { MemoryStudio } from '../characters/studio-store.ts';
import { memoryCheers } from '../cheers/cheer-routes.ts';
import { memoryClientErrors } from '../client-errors/client-error-routes.ts';
import { memoryPauses } from '../pause/pause-routes.ts';
import { memoryLobby } from '../table/table-state.ts';
import { createLogger } from '../platform/logging/logger.ts';
import { fingerprintSubscription } from './fingerprint.ts';
import { LIVE_LIMITS, LiveHub, systemTimers, type LiveLimits, type LiveTimers } from './hub.ts';
import { registerLiveRoute } from './live-routes.ts';
import { LiveRegistry } from './registry.ts';

/**
 * The HTTP application with the live session (docs/adr/0033-live-session.md), for every
 * composition (`main.ts`, `testing/ravenford-app.ts`). Fingerprints come from a second
 * instance of the same application built from the same engine, stores and authenticator, with
 * a silent logger: it serves only injected requests, registers no live route of its own,
 * starts no worker, and is built on the first subscription and closed with the application.
 * Closing the application first ends every stream with `shutdown`.
 */
export interface LiveAppOptions {
  readonly limits?: Partial<LiveLimits>;
  readonly timers?: LiveTimers;
}

export function buildLiveApp(
  deps: Omit<AppDependencies, 'presence'>,
  options: LiveAppOptions = {},
): { readonly app: FastifyInstance; readonly hub: LiveHub } {
  const limits = { ...LIVE_LIMITS, ...options.limits };
  const timers = options.timers ?? systemTimers;
  const registry = new LiveRegistry({
    now: () => timers.now(),
    graceMs: limits.graceMs,
    perActor: limits.perActor,
    perProcess: limits.perProcess,
  });
  // One table for the application and its fingerprint twin, so a roll signals its viewers.
  const notes = deps.notes ?? memoryNotes();
  const shared: AppDependencies = {
    notes,
    studio: deps.studio ?? { store: new MemoryStudio(notes.store) },
    ...deps,
    table: deps.table ?? memoryTable(),
    // And one lobby: a pause or a "ready" signals its viewers too (ADR 0043 §6).
    lobby: deps.lobby ?? memoryLobby(),
    // And one chat, so a message signals its readers (ADR 0044 §1).
    chat: deps.chat ?? memoryChat(),
    // And one set of marks, so a ping reaches every board (ADR 0057 §5).
    marks: deps.marks ?? memoryMarks(),
    // And one set of handouts, so a new one signals its readers (ADR 0044 §5).
    handouts: deps.handouts ?? memoryHandouts(),
    // And one set of envelopes, so a sealed one signals the party (ADR 0073 §9).
    envelopes: deps.envelopes ?? memoryEnvelopes(),
    // And one set of stars and wishes, so a new one signals its readers (ADR 0071 §2).
    reflections: deps.reflections ?? memoryReflections(),
    // And one agreement, so a page written or understood signals its readers (ADR 0071 §4).
    agreement: deps.agreement ?? memoryAgreement(),
    // And one end, so a campaign finished or a keepsake chosen signals its readers (ADR 0072 §2).
    ending: deps.ending ?? memoryEnding(),
    // And one board of cheers, so applause reaches every screen (ADR 0072 §3).
    cheers: deps.cheers ?? memoryCheers(),
    // And one board of requests for a pause, so one signals the DM and its asker (ADR 0073 §2).
    pauses: deps.pauses ?? memoryPauses(),
    // And one list of what broken pages reported, so a report signals the DM (ADR 0073 §1).
    clientErrors: deps.clientErrors ?? memoryClientErrors(),
    presence: registry,
  };
  const app = buildApp(shared);
  let mirror: FastifyInstance | null = null;
  const twin = () =>
    (mirror ??= buildApp({
      ...shared,
      logger: createLogger({ service: 'live-fingerprint', level: 'silent' }),
    }));
  const hub = new LiveHub({
    registry,
    timers,
    limits,
    logger: deps.logger,
    fingerprint: (subscription) =>
      fingerprintSubscription(twin(), deps.authenticator, subscription),
  });
  registerLiveRoute(app, {
    engine: deps.engine,
    authenticator: deps.authenticator,
    hub,
    credentialHeader: credentialHeaderOf(deps),
  });
  app.addHook('preClose', async () => {
    await hub.shutdown();
  });
  app.addHook('onClose', async () => {
    await mirror?.close();
  });
  return { app, hub };
}
