import { expect, it } from 'vitest';
import { TOKENS, get, post, ravenfordApp } from '../testing/ravenford-app.ts';

it('offers neither a chat history nor a composer at the physical table', async () => {
  const app = await ravenfordApp();
  try {
    for (const [perspective, token] of [
      ['DM', TOKENS.dm],
      ['PLAYER', TOKENS.player],
    ] as const) {
      const path = '/campaigns/ravenford/chat?perspective=' + perspective;
      expect((await get(app, path, token)).statusCode).toBe(404);
      expect(
        (
          await post(
            app,
            path,
            { channel: 'table', voice: 'out-of-character', text: 'Hello' },
            token,
          )
        ).statusCode,
      ).toBe(404);
    }
  } finally {
    await app.close();
  }
});
