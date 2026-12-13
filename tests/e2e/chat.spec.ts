import { expect } from '@playwright/test';

import { UI_PARTY_CAMPAIGNS } from '../../apps/server/src/testing/ui-party-campaigns.ts';
import { test } from './support/journey.ts';
import { enterWorld, TOKENS } from './support/session.ts';
import { openSheet } from './support/shell.ts';

test('players share a public roll at the table without a message feed', async ({ browser }) => {
  const dm = await (await browser.newContext()).newPage();
  const player = await (await browser.newContext()).newPage();
  const campaign = UI_PARTY_CAMPAIGNS.chat;
  const requests: string[] = [];
  for (const [page, token] of [
    [dm, TOKENS.dm],
    [player, TOKENS.player],
  ] as const) {
    page.on('request', (request) => requests.push(new URL(request.url()).pathname));
    await enterWorld(page, token, campaign);
    await openSheet(page, 'Dice');
    await expect(page.locator('#dock-chat, #sheet-chat')).toHaveCount(0);
  }
  const dice = player.locator('#sheet-dice');
  await dice.getByRole('button', { name: 'Add a d20', exact: true }).click();
  await dice.getByRole('button', { name: 'Roll', exact: true }).click();
  for (const page of [player, dm]) {
    const rolls = page.locator('#sheet-dice .dice-log-entry');
    await expect(rolls).toHaveCount(1, { timeout: 15000 });
    await expect(rolls.first()).toContainText('Elowen Starwhisper');
  }
  expect(requests.filter((path) => path.endsWith('/chat'))).toEqual([]);
});
