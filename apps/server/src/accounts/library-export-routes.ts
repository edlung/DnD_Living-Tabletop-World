import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';

import type { SignInDependencies } from '../auth/sign-in.ts';
import { EXPORT_FORMATS } from '../campaigns/export/content.ts';
import {
  exportArchive,
  exportFileName,
  exportSourceOf,
} from '../campaigns/export/export-archive.ts';
import type { CampaignLibrary } from '../campaigns/library.ts';
import { sendError } from '../http/errors.ts';
import type { AccountStore } from './account-store.ts';
import { accountOf } from './accounts.ts';

/**
 * A library campaign for other platforms (docs/adr/0076-campaign-export.md §5): a signed-in account
 * — the one the library already lets read the campaign and start it as its DM — downloads a party
 * size of it as a Foundry VTT module, a Markdown pack or its maps. One export at a time for an
 * account: a second answers 429 while the first is written.
 */
export interface LibraryExportDependencies {
  readonly signIn: SignInDependencies & { readonly accounts: AccountStore };
  readonly library: CampaignLibrary;
}

const params = z
  .object({
    libraryId: z.string().regex(/^[a-z][a-z0-9-]{0,47}$/),
    format: z.enum(EXPORT_FORMATS),
  })
  .strict();
const query = z.object({ variant: z.string().regex(/^[a-z0-9][a-z0-9-]{0,47}$/) }).strict();

export function registerLibraryExportRoutes(
  app: FastifyInstance,
  deps: LibraryExportDependencies,
): void {
  const signedIn = (request: FastifyRequest) => accountOf(deps.signIn, request.headers.cookie);
  const running = new Set<string>();

  app.get('/account/library/:libraryId/export/:format', async (request, reply) => {
    const current = await signedIn(request);
    if (!current) return sendError(reply, request, 'UNAUTHENTICATED');
    const path = params.safeParse(request.params);
    const search = query.safeParse(request.query);
    if (!path.success || !search.success) return sendError(reply, request, 'INVALID_REQUEST');
    const { accountId } = current.account;
    if (running.has(accountId)) return sendError(reply, request, 'RATE_LIMITED');
    running.add(accountId);
    try {
      const { libraryId, format } = path.data;
      const source = await exportSourceOf(deps.library, libraryId, search.data.variant, format);
      if (!source) return await sendError(reply, request, 'NOT_FOUND');
      const archive = exportArchive(source, format);
      const name = exportFileName(source, format);
      request.log.info(
        {
          accountId,
          library: libraryId,
          variant: search.data.variant,
          format,
          bytes: archive.length,
        },
        'library campaign exported',
      );
      return await reply
        .header('cache-control', 'no-store')
        .header(
          'content-disposition',
          `attachment; filename="${name.ascii}"; filename*=UTF-8''${encodeURIComponent(name.utf8)}`,
        )
        .type('application/zip')
        .send(Buffer.from(archive));
    } finally {
      running.delete(accountId);
    }
  });
}
