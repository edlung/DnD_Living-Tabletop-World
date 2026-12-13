import { expect, test } from '@playwright/test';

import { closePages, freshPage } from './support/pages.ts';
import { expectAccessible } from './support/axe.ts';
import { openSheet } from './support/shell.ts';
import {
  SIGN_IN_CAMPAIGNS,
  SIGN_IN_ORIGIN,
  WORDS,
  accessState,
  dmToken,
  joinPath,
} from './support/sign-in.ts';

// Every page of the journey closes with it (`support/pages.ts` says why).
test.afterEach(closePages);

/**
 * The DM writes and revises the agreement and checks the first-evening list. The television
 * stays on the illustrated scene and receives no agreement data.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const WAIT = { timeout: 15_000 };

test('the DM reads the agreement at the first meeting while the TV keeps its illustration', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const campaign = SIGN_IN_CAMPAIGNS.agreement;
  const words = WORDS.en;

  const tv = await freshPage(browser);
  const agreementRequests: string[] = [];
  tv.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api/campaigns/' + campaign + '/agreement') agreementRequests.push(path);
  });
  await tv.goto('/display');
  const code = tv.locator('.display-code');
  await expect(code).toHaveText(/^\S{4} \S{4}$/, WAIT);
  const dm = await freshPage(browser);
  await dm.goto(joinPath(dmToken(campaign)));
  const invited = accessState(dm, words.invited);
  await invited.getByLabel('Your name at the table', { exact: true }).fill('Ada');
  await invited.getByLabel('Login', { exact: true }).fill('ada-agreement');
  await invited.getByLabel('Password', { exact: true }).fill('a lantern in the rain');
  await invited.getByRole('button', { name: words.takeSeat, exact: true }).click();
  await openSheet(dm, 'Table screen');
  const screen = dm.locator('#sheet-screen');
  await screen.getByLabel('The screen’s code', { exact: true }).fill(await code.innerText());
  await screen.getByRole('button', { name: 'Pair', exact: true }).click();
  await expect(screen.getByRole('status')).toHaveText(
    'The screen is paired: it shows what you choose below.',
  );

  await openSheet(dm, 'Session');
  const sheet = dm.locator('#sheet-session');

  // The page is written and shown; the TV reads it.
  const tool = sheet.getByRole('region', { name: 'The table’s agreement' });
  await tool.getByLabel('Anything else, one per line (optional)', { exact: true }).fill('Spiders');
  await tool.getByLabel('Our sign for a pause (optional)', { exact: true }).fill('Raise a hand');
  await tool.getByRole('button', { name: 'Save the agreement', exact: true }).click();
  const agreement = tool.locator('.agreement-page');
  await expect(agreement).toContainText('Spiders', WAIT);
  await expect(agreement).toContainText('Raise a hand');
  await tool.getByRole('radio', { name: /^Cosy/ }).check();
  await tool.getByRole('button', { name: 'Save the changes', exact: true }).click();
  await expect(agreement).toContainText('Cosy: warm, funny, nobody is in real danger', WAIT);
  await expect(tv.locator('.display-scene')).toBeVisible(WAIT);
  await expect(tv.locator('main')).not.toContainText('Spiders');
  expect(agreementRequests).toEqual([]);
  await expectAccessible(tv, 'the television while the agreement is read');

  // A campaign the same DM starts anew: nothing has been played, and the Session sheet says what
  // to do before the first evening — ticked as it is done, with the way to the DM's guide.
  await dm.getByRole('button', { name: 'My campaigns', exact: true }).click();
  await dm.getByRole('button', { name: 'In English: The Missing Caravan', exact: true }).click();
  await openSheet(dm, 'Session');
  const first = sheet.getByRole('region', { name: 'Before the first evening' });
  const step = first.getByRole('listitem').filter({ hasText: 'Write the table’s agreement' });
  await expect(step).toBeVisible(WAIT);
  await expect(step).not.toContainText('(done)');
  await sheet
    .getByRole('region', { name: 'The table’s agreement' })
    .getByRole('button', { name: 'Save the agreement', exact: true })
    .click();
  await expect(step).toContainText('(done)', WAIT);
  await expectAccessible(dm, 'the Session sheet before the first evening');
  await first.getByRole('button', { name: 'How to run the game', exact: true }).click();
  const guide = dm.getByRole('dialog', { name: 'How to play' });
  await expect(guide).toContainText('Before the evening');
});
