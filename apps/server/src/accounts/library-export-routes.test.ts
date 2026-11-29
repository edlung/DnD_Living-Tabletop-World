import Fastify from 'fastify';
import { beforeAll, describe, expect, it } from 'vitest';

import { ACCOUNT_COOKIE } from '@ltw/contracts';

import type { SignInDependencies } from '../auth/sign-in.ts';
import { hashToken, newToken } from '../auth/tokens.ts';
import { loadCampaignLibrary, type CampaignLibrary } from '../campaigns/library.ts';
import { text, unzip } from '../testing/unzip.ts';
import { InMemoryAccountStore } from './account-store.ts';
import { registerLibraryExportRoutes } from './library-export-routes.ts';

const TOKEN = newToken();
let library: CampaignLibrary;

beforeAll(async () => {
  library = await loadCampaignLibrary();
}, 60_000);

async function app() {
  const accounts = new InMemoryAccountStore();
  const now = Date.now();
  await accounts.createAccount({
    accountId: 'a-1',
    login: 'dm',
    passwordHash: 'x',
    displayName: 'DM',
    createdAt: new Date(now).toISOString(),
    passwordChangedAt: new Date(now).toISOString(),
  });
  await accounts.createSession({
    sessionId: 's-1',
    tokenHash: hashToken(TOKEN),
    accountId: 'a-1',
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 3_600_000).toISOString(),
  });
  const server = Fastify();
  const signIn = { accounts, clock: { now: () => Date.now() } } as unknown as SignInDependencies & {
    accounts: InMemoryAccountStore;
  };
  registerLibraryExportRoutes(server, { signIn, library });
  return server;
}

const cookie = { cookie: `${ACCOUNT_COOKIE}=${TOKEN}` };

describe('a library campaign for other platforms', () => {
  it('is for a signed-in account only, and only for a campaign and party size the library has', async () => {
    const server = await app();
    const url = '/account/library/dragon-retirement/export/foundry?variant=4-players';
    expect((await server.inject({ url })).statusCode).toBe(401);
    expect(
      (await server.inject({ url: url.replace('foundry', 'roll20'), headers: cookie })).statusCode,
    ).toBe(400);
    expect(
      (await server.inject({ url: url.replace('4-players', '4 players'), headers: cookie }))
        .statusCode,
    ).toBe(400);
    expect(
      (
        await server.inject({
          url: url.replace('dragon-retirement', 'no-such-campaign'),
          headers: cookie,
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (await server.inject({ url: url.replace('4-players', '9-players'), headers: cookie }))
        .statusCode,
    ).toBe(404);
  });

  it('downloads the Foundry module as a zip named after the campaign', async () => {
    const server = await app();
    const response = await server.inject({
      url: '/account/library/dragon-retirement/export/foundry?variant=4-players',
      headers: cookie,
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('application/zip');
    expect(response.headers['content-disposition']).toContain(
      'dragon-retirement-4-players-foundry.zip',
    );
    expect(response.headers['cache-control']).toBe('no-store');
    const files = unzip(new Uint8Array(response.rawPayload));
    const manifest = JSON.parse(text(files.get('ltw-dragon-retirement-4-players/module.json'))) as {
      id: string;
    };
    expect(manifest.id).toBe('ltw-dragon-retirement-4-players');
    const data = JSON.parse(
      text(files.get('ltw-dragon-retirement-4-players/data/campaign.json')),
    ) as {
      scenes: { width: number; grid: { size: number } }[];
    };
    // The real pictures' sizes: a battle map's grid is its width over the battlefield's.
    expect(data.scenes.some((s) => s.grid.size >= 50 && s.width > 500)).toBe(true);
  }, 60_000);

  it('downloads the maps with a real PNG inside each Universal VTT file', async () => {
    const server = await app();
    const response = await server.inject({
      url: '/account/library/dragon-retirement/export/maps?variant=4-players',
      headers: cookie,
    });
    expect(response.statusCode).toBe(200);
    const files = unzip(new Uint8Array(response.rawPayload));
    const map = [...files.entries()].find(([path]) => path.endsWith('.dd2vtt'));
    expect(map).toBeDefined();
    const vtt = JSON.parse(text(map?.[1])) as { image: string };
    expect(Buffer.from(vtt.image, 'base64').subarray(1, 4).toString()).toBe('PNG');
  }, 60_000);

  it('downloads the Markdown pack', async () => {
    const server = await app();
    const response = await server.inject({
      url: '/account/library/moon-pearl/export/markdown?variant=four-players',
      headers: cookie,
    });
    expect(response.statusCode).toBe(200);
    const files = unzip(new Uint8Array(response.rawPayload));
    expect([...files.keys()].some((path) => path.endsWith('/README.md'))).toBe(true);
  }, 60_000);
});
