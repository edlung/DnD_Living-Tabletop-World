import { expect } from '@playwright/test';

import { test } from './support/journey.ts';
import { dockButton, openSheet } from './support/shell.ts';
import {
  SIGN_IN_CAMPAIGNS,
  SIGN_IN_ORIGIN,
  invite,
  joinAsDm,
  openInvitation,
} from './support/sign-in.ts';

test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

test('an invited phone stays on its own scene when the DM chooses a location for the television', async ({
  browser,
}) => {
  const campaign = SIGN_IN_CAMPAIGNS.online;
  const dm = await (await browser.newContext()).newPage();
  const player = await (await browser.newContext()).newPage();
  await joinAsDm(dm, campaign);
  await openInvitation(player, await invite(dm, 'Elowen Starwhisper'));
  const scene = player.getByRole('region', { name: 'Scene', exact: true });
  await expect(scene).toBeVisible();

  const lobby = '/api/campaigns/' + campaign + '/lobby?perspective=DM';
  expect(
    (
      await dm.request.post(lobby, {
        data: { mode: 'online' },
        headers: { origin: SIGN_IN_ORIGIN },
      })
    ).status(),
  ).toBe(400);
  expect(await (await dm.request.get(lobby)).json()).toMatchObject({ mode: 'table' });
  await openSheet(dm, 'Table screen');
  const location = dm.getByLabel('Illustrated location', { exact: true });
  await location.selectOption('golden-stag-inn');
  await expect(location).toHaveValue('golden-stag-inn');
  await expect(scene).toBeVisible();
  await expect(dockButton(player, 'Table screen')).toHaveCount(0);
  await expect(player.locator('#sheet-shared, .display-code')).toHaveCount(0);
});
