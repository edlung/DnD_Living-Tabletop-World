import { expect, test, type Page } from '@playwright/test';

import boundary from '../../fixtures/ravenford/knowledge-boundary.json' with { type: 'json' };
import { closePages, freshPage } from './support/pages.ts';
import { expectAccessible } from './support/axe.ts';
import { holdResponse, isLiveStream } from './support/session.ts';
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
 * The DM closes an evening, writes a reflection and reads the next recap aloud. A paired TV
 * keeps its selected location and receives no private wishes.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const LIVE = { timeout: 15_000 };
const FIRST = 'Session 1: Arrival in Ravenford';
const LINE = 'We swore to find the missing caravan.';
const BRANN_STAR = 'Brann held the bridge alone.';
const BRANN_WISH = 'More riddles, please.';
const SPACED_CODE = /^[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}$/;

/** Everything a page received, the live stream aside. */
function collectBodies(page: Page): () => Promise<string> {
  const bodies: Promise<string>[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.startsWith('/api/') && !isLiveStream(response)) {
      bodies.push(response.text().catch(() => ''));
    }
  });
  return async () => (await Promise.all(bodies)).join('\n');
}

test('the DM reads the recap for the next evening while the TV keeps its illustration', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const campaign = SIGN_IN_CAMPAIGNS.ritual;

  // The TV waits with its code; the DM pairs it.
  const tv = await freshPage(browser);
  const received = collectBodies(tv);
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

  // A player takes Elowen's seat.
  const link = await invite(dm, 'Elowen Starwhisper');
  const player = await freshPage(browser);
  await openInvitation(player, link);
  await expect(player.locator('nav.dock')).toBeVisible(LIVE);

  // The DM closes the evening with a line of their own and keeps the TV paired.
  await openSheet(dm, 'Session');
  const sheet = dm.locator('#sheet-session');
  await sheet.getByRole('button', { name: 'End the session', exact: true }).click();
  const moments = sheet.getByRole('group', { name: 'The evening’s moments' });
  await moments
    .getByLabel('What mattered most tonight, in your own words (optional)', { exact: true })
    .fill(LINE);
  await sheet.getByRole('checkbox', { name: 'Unpair the table’s screens', exact: true }).uncheck();
  // A narrator takes its time: held, the chapter's answer leaves the sheet saying what goes on,
  // though the session — and the panel that closed it — is already gone from the table.
  const chapter = await holdResponse(dm, (url) =>
    url.pathname.endsWith(`/campaigns/${campaign}/chronicle`),
  );
  await sheet.getByRole('button', { name: 'Yes, end the session', exact: true }).click();
  await chapter.requested;
  await expect(
    sheet.getByRole('status').filter({
      hasText: 'Writing the chapter… A narrator can take a minute or two.',
    }),
  ).toBeVisible(LIVE);
  await expect(sheet.getByRole('button', { name: 'Start the session', exact: true })).toHaveCount(
    0,
  );
  chapter.release();
  const closed = sheet.locator('.session-ended');
  // This server has a narrator (the local provider): whichever prose, the sheet says which.
  await expect(closed).toContainText(/Chapter written( as the plain record: [^.]+)?\./, LIVE);
  await expect(closed).not.toContainText('The table’s screens are unpaired.');

  const television = tv.locator('.display-scene');
  await expect(television).toBeVisible(LIVE);
  const after = sheet.getByRole('region', { name: 'Stars and wishes' });
  await after.getByText('Write a star and a wish for someone', { exact: true }).click();
  await after.getByLabel('Whose words', { exact: true }).selectOption({ label: 'Brann Ironvale' });
  await after.getByLabel('Star (everyone reads it)', { exact: true }).fill(BRANN_STAR);
  await after.getByLabel('Wish (only you read it)', { exact: true }).fill(BRANN_WISH);
  await after.getByRole('button', { name: 'Keep them', exact: true }).click();
  await expect(after).toContainText(BRANN_STAR, LIVE);
  await expect(tv.locator('main')).not.toContainText(BRANN_WISH);
  await expectAccessible(tv, 'the paired television at the end of the evening');
  await expect(player.getByRole('region', { name: 'Previously…' })).toContainText(FIRST, LIVE);

  await expect(sheet.getByRole('radio', { name: 'Online', exact: true })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Start the session', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Pause the game', exact: true })).toBeVisible(
    LIVE,
  );
  await expect(sheet.getByRole('alert')).toHaveCount(0);

  const recap = sheet
    .locator('details')
    .filter({ has: dm.locator('summary', { hasText: 'Previously…' }) });
  await recap.locator('summary').click();
  await expect(recap.getByRole('article', { name: FIRST })).toContainText(LINE, LIVE);
  await expectAccessible(dm, 'the running session’s recap to read aloud');
  await expect(player.locator('#sheet-shared')).toHaveCount(0);
  await expect(television).toBeVisible();
  const bodies = await received();
  expect(bodies).not.toContain(BRANN_STAR);
  expect(bodies, 'the screen received a wish').not.toContain(BRANN_WISH);
  for (const marker of boundary.forbiddenMarkers.PARTY) {
    expect(bodies, `the screen received ${marker}`).not.toContain(marker);
  }
});
