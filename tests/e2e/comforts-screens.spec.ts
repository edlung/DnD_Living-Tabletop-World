import { expect, test } from '@playwright/test';

import { closePages, freshPage } from './support/pages.ts';
import { expectAccessible } from './support/axe.ts';
import { openSheet } from './support/shell.ts';
import {
  SIGN_IN_CAMPAIGNS,
  SIGN_IN_ORIGIN,
  invite,
  joinAsDm,
  openInvitation,
} from './support/sign-in.ts';

// Every page of the journey closes with it (`support/pages.ts` says why).
test.afterEach(closePages);

/**
 * The DM pauses and resumes a break while a player waits and the paired TV shows its scene.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const LIVE = { timeout: 15_000 };
const SPACED_CODE = /^[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}$/;
const ELOWEN = 'Elowen Starwhisper';

test('the players see the break while the TV keeps the selected location', async ({ browser }) => {
  test.setTimeout(180_000);
  const campaign = SIGN_IN_CAMPAIGNS.comforts;

  // The TV waits with its code; the DM pairs it.
  const tv = await freshPage(browser);
  await tv.goto('/display');
  const code = tv.locator('.display-code');
  await expect(code).toHaveText(SPACED_CODE, LIVE);
  const dm = await freshPage(browser);
  await joinAsDm(dm, campaign);
  await openSheet(dm, 'Table screen');
  const screen = dm.locator('#sheet-screen');
  await screen.getByLabel('The screen’s code', { exact: true }).fill(await code.innerText());
  await screen.getByRole('button', { name: 'Pair', exact: true }).click();
  await expect(screen.getByRole('status')).toHaveText(
    'The screen is paired: it shows what you choose below.',
  );
  await expect(tv.locator('.display-cast')).toBeVisible(LIVE);

  await screen
    .getByLabel('Illustrated location', { exact: true })
    .selectOption({ label: 'North Gate' });
  const place = tv.getByRole('heading', { level: 1, name: 'North Gate', exact: true });
  await expect(place).toBeVisible(LIVE);
  const link = await invite(dm, ELOWEN);
  const player = await freshPage(browser);
  await openInvitation(player, link);
  await expect(player.locator('nav.dock')).toBeVisible(LIVE);
  await openSheet(player, 'Dice');
  await expect(player.getByRole('group', { name: 'Without words' })).toHaveCount(0);
  await expect(tv.locator('.cheer-layer')).toHaveCount(0);
  await expect(tv.locator('html')).not.toHaveAttribute('data-text-size');

  // The DM's count stands a few seconds short of an hour (the count itself is
  // `break-timer.test.ts`'s); asked to remind, the DM's screen offers the break.
  const sessionId = await dm.evaluate(async (id) => {
    const lobby = (await (await fetch(`/api/campaigns/${id}/lobby?perspective=DM`)).json()) as {
      session: { sessionId: string } | null;
    };
    return lobby.session?.sessionId ?? '';
  }, campaign);
  expect(sessionId).not.toBe('');
  await dm.evaluate(
    ([key, id]) => {
      const state = {
        sessionId: id,
        played: 60 * 60_000 - 1_000,
        seenAt: Date.now() - 2_000,
        pausedAt: null,
        onBreak: false,
        shown: false,
        resume: null,
        askAt: 0,
        awaited: false,
      };
      window.localStorage.setItem(key, JSON.stringify(state));
    },
    [`ltw.break:${campaign}`, sessionId] as const,
  );
  await dm.reload();
  await expect(dm.locator('nav.dock')).toBeVisible(LIVE);
  await openSheet(dm, 'Session');
  await dm
    .locator('#sheet-session')
    .getByLabel('Remind me to take a break', { exact: true })
    .selectOption({ label: 'After 60 minutes of play' });
  const ask = dm.getByRole('region', { name: 'Time for a break?', exact: true });
  await expect(ask).toBeVisible(LIVE);
  await ask.getByRole('button', { name: 'Take a break', exact: true }).click();
  await expect(dm.getByRole('region', { name: 'Break', exact: true })).toContainText(
    'A break. The game is paused.',
    LIVE,
  );

  await expect(place).toBeVisible();
  await expectAccessible(tv, 'the paused table’s television');
  await expect(player.getByText('The DM paused the game. It waits until they resume.')).toBeVisible(
    LIVE,
  );

  // The DM resumes from the Session sheet, not from the card: the break is over all the same,
  // the card clears, and the scene stays on the TV.
  await dm
    .locator('#sheet-session')
    .getByRole('button', { name: 'Resume the game', exact: true })
    .click();
  await expect(
    dm.locator('#sheet-session').getByRole('button', { name: 'Pause the game', exact: true }),
  ).toBeVisible(LIVE);
  await expect(dm.getByRole('region', { name: 'Break', exact: true })).toHaveCount(0, LIVE);
  await expect(dm.locator('.break-said')).toHaveText('The game is on again.');
  await expect(place).toBeVisible();
  await expect(player.getByText('The DM paused the game. It waits until they resume.')).toBeHidden(
    LIVE,
  );
});
