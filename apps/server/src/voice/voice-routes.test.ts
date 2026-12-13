import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { TOKENS, get, post, ravenfordApp } from '../testing/ravenford-app.ts';
import { relayCredentials } from './voice-routes.ts';
describe('the family table', () => {
  it('opens no voice rooms or relays for any seat', async () => {
    const app = await ravenfordApp();
    try {
      for (const token of [TOKENS.player, TOKENS.dm]) {
        for (const resource of ['stream', 'ice'])
          expect((await get(app, '/campaigns/ravenford/voice/' + resource, token)).statusCode).toBe(
            404,
          );
        for (const resource of ['signal', 'mute', 'remove'])
          expect(
            (await post(app, '/campaigns/ravenford/voice/' + resource, {}, token)).statusCode,
          ).toBe(404);
      }
    } finally {
      await app.close();
    }
  });
  it('can read the credential format of an older relay configuration', () => {
    const secret = 'a long shared relay secret';
    const now = Date.parse('2026-11-04T12:00:00.000Z');
    const server = relayCredentials(
      { urls: ['turn:relay.example:3478'], secret: { reveal: () => secret } },
      'ravenford',
      now,
    );
    const expiry = Math.floor(now / 1000) + 3600;
    expect(server).toEqual({
      urls: ['turn:relay.example:3478'],
      username: `${String(expiry)}:ravenford`,
      credential: createHmac('sha1', secret)
        .update(`${String(expiry)}:ravenford`)
        .digest('base64'),
    });
    expect(JSON.stringify(server)).not.toContain(secret);
  });
});
