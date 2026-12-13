import { expect as baseExpect, test, type Browser, type Page } from '@playwright/test';

import { openSheet } from './support/shell.ts';
import {
  SIGN_IN_CAMPAIGNS,
  SIGN_IN_ORIGIN,
  invite,
  joinAsDm,
  joinPath,
  openInvitation,
  tokenOf,
} from './support/sign-in.ts';

/**
 * A paired television follows the party’s fight, stays clear of personal check requests,
 * accepts a remote control and recovers after losing its connection.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const expect = baseExpect.configure({ timeout: 15_000 });
const CAMPAIGN = SIGN_IN_CAMPAIGNS.room;
const CODE = /^[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}$/;

async function pairedTv(browser: Browser, dm: Page): Promise<Page> {
  const tv = await (
    await browser.newContext({ viewport: { width: 1920, height: 1080 } })
  ).newPage();
  await tv.goto('/display');
  const code = tv.locator('.display-code');
  await expect(code).toHaveText(CODE);
  await openSheet(dm, 'Table screen');
  const screens = dm.locator('#sheet-screen');
  await screens.getByLabel('The screen’s code', { exact: true }).fill(await code.innerText());
  await screens.getByRole('button', { name: 'Pair', exact: true }).click();
  await expect(tv.locator('main.display')).toHaveAttribute('data-cast', 'scene');
  return tv;
}

test('the screen follows a fight, keeps the turn order clear and survives a lost network', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const dm = await (await browser.newContext()).newPage();
  await joinAsDm(dm, CAMPAIGN);
  const tv = await pairedTv(browser, dm);
  const screen = tv.locator('main.display');
  // Type follows the screen: 16 px at 1080 lines.
  expect(await tv.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('16px');

  // The DM's sheet says what a scene cast to the party does in a fight.
  const form = dm.locator('#sheet-screen').getByRole('region', { name: 'On the television' });
  await expect(form).toContainText('Combat opens with initiative.');

  // A fight nobody's character takes part in: the television continues to show its location.
  await openSheet(dm, 'Encounter');
  await dm
    .locator('#sheet-encounter')
    .getByRole('button', { name: 'Start encounter', exact: true })
    .click();
  await openSheet(dm, 'Table screen');
  await expect(tv.locator('.display-scene')).toBeVisible();
  await expect(screen).toHaveAttribute('data-cast', 'scene');

  // A player takes a seat: the party fights, and the screen shows the battlefield by itself.
  const link = await invite(dm, 'Elowen Starwhisper');
  const player = await (await browser.newContext()).newPage();
  await openInvitation(player, joinPath(tokenOf(link)));
  await expect(screen).toHaveAttribute('data-cast', 'battlefield');
  await openSheet(dm, 'Table screen');
  await expect(tv.locator('.display-battle .encounter-anchor')).toBeVisible();

  await openSheet(dm, 'Dice');
  const dice = dm.locator('#sheet-dice');
  await dice
    .getByLabel('Character', { exact: true })
    .last()
    .selectOption({ label: 'Elowen Starwhisper' });
  await dice.getByLabel('Check', { exact: true }).last().selectOption({ label: 'Perception' });
  await dice.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(player.locator('.asked-check')).toContainText('Perception');
  await expect(tv.locator('.display-waiting-strip')).toHaveCount(0);
  await expect(tv.locator('.display-battle .encounter-anchor')).toBeVisible();

  // The quiet corner goes; while sound waits for its press only "Sound on" stays.
  const corner = tv.locator('.display-corner');
  await expect(corner).toHaveClass(/is-idle is-waiting/, { timeout: 10_000 });
  await expect(corner.getByRole('button', { name: 'Sound on', exact: true })).toBeVisible();
  await expect(
    corner.getByRole('button', { name: 'Unpair this screen', exact: true }),
  ).toBeHidden();
  // A remote: an arrow brings focus to the corner, the arrows step, OK presses.
  await tv.keyboard.press('ArrowRight');
  await expect(corner.getByRole('button').first()).toBeFocused();
  await tv.keyboard.press('ArrowRight');
  await expect(corner.getByRole('button').nth(1)).toBeFocused();
  await tv.keyboard.press('ArrowLeft');
  await expect(corner.getByRole('button').first()).toBeFocused();
  // The question keeps focus on its safe answer, and gives it back.
  await corner.getByRole('button', { name: 'Unpair this screen', exact: true }).focus();
  await tv.keyboard.press('Enter');
  await expect(corner.getByRole('button', { name: 'Keep', exact: true })).toBeFocused();
  await tv.keyboard.press('Enter');
  await expect(
    corner.getByRole('button', { name: 'Unpair this screen', exact: true }),
  ).toBeFocused();

  // The network goes: the room is told; the DM casts meanwhile; back, the screen shows the present.
  await tv.context().setOffline(true);
  const plate = tv.locator('.display-link-plate');
  await expect(plate).toContainText('No connection to the table');
  await openSheet(dm, 'Table screen');
  await form
    .getByLabel('Illustrated location', { exact: true })
    .selectOption({ label: 'North Gate' });
  await tv.context().setOffline(false);
  await expect(plate).toHaveCount(0);
  await expect(screen).toHaveAttribute('data-cast', 'battlefield');
  await openSheet(dm, 'Encounter');
  await dm.getByRole('button', { name: 'End encounter', exact: true }).click();
  await dm.getByRole('button', { name: 'Yes, end encounter', exact: true }).click();
  await expect(tv.getByRole('heading', { level: 1, name: 'North Gate' })).toBeVisible({
    timeout: 45000,
  });
});

test('a screen that cannot reach the table tries again by itself', async ({ browser }) => {
  test.setTimeout(60_000);
  const tv = await (await browser.newContext()).newPage();
  await tv.route('**/api/display/**', (route) => route.abort('failed'));
  await tv.goto('/display');
  await expect(tv.getByRole('alert')).toContainText('The table could not be reached');
  await expect(tv.getByText('The screen tries again by itself.')).toBeVisible();
  await tv.unroute('**/api/display/**');
  // Nobody presses "Try again": the code comes by itself.
  await expect(tv.locator('.display-code')).toHaveText(CODE, { timeout: 25_000 });
});
