import { expect } from '@playwright/test';

import { test } from './support/journey.ts';
import { openSheet } from './support/shell.ts';
import {
  SIGN_IN_CAMPAIGNS,
  SIGN_IN_ORIGIN,
  invite,
  joinAsDm,
  openInvitation,
} from './support/sign-in.ts';

test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

test('the DM and an invited player play without connecting to voice or opening a microphone', async ({
  browser,
}) => {
  const campaign = SIGN_IN_CAMPAIGNS.voice;
  const dm = await (await browser.newContext()).newPage();
  const player = await (await browser.newContext()).newPage();
  const requests: string[] = [];
  for (const page of [dm, player]) {
    page.on('request', (request) => requests.push(new URL(request.url()).pathname));
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => {
        document.documentElement.dataset['microphoneRequested'] = 'true';
        return Promise.reject(new Error('No microphone at the table'));
      };
    });
  }
  await joinAsDm(dm, campaign);
  await openInvitation(player, await invite(dm, 'Elowen Starwhisper'));
  for (const page of [dm, player]) {
    await openSheet(page, 'Dice');
    await expect(page.locator('#sheet-dice')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Join the voice' })).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-microphone-requested');
    const answer = await page.request.get('/api/campaigns/' + campaign + '/voice/ice');
    expect(answer.status()).toBe(404);
  }
  expect(requests.filter((path) => path.includes('/voice/'))).toEqual([]);
});
