import { expect, test, type Page } from '@playwright/test';

import { UI_PARTY_CAMPAIGNS } from '../../apps/server/src/testing/ui-party-campaigns.ts';
import { expectAccessible } from './support/axe.ts';
import { closePages, freshPage } from './support/pages.ts';
import { enterWorld, TOKENS } from './support/session.ts';
import { expectDockFits, openSheet } from './support/shell.ts';

// Every page of the journey closes with it (`support/pages.ts` says why).
test.afterEach(closePages);

/**
 * Screen-local text size, public rolls and the DM’s break reminder in a physical session. A
 * separate journey follows the paired television during a break.
 */
const campaignOf = () =>
  test.info().project.name === 'ipad'
    ? UI_PARTY_CAMPAIGNS.comfortsIpad
    : UI_PARTY_CAMPAIGNS.comforts;

const API = 'http://127.0.0.1:4311';
const WAIT = { timeout: 15_000 };
const PAUSED = 'The DM paused the game. It waits until they resume.';
const SETTINGS = 'This screen: sound, motion, text size';

const asDm = { authorization: `Bearer ${TOKENS.dm}` };
const rootSize = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
test('a viewer makes this screen’s text larger, and it stays', async ({ browser }) => {
  test.setTimeout(120_000);
  const page = await freshPage(browser);
  await enterWorld(page, TOKENS.player, campaignOf());
  await openSheet(page, 'Dice');
  const dice = page.locator('#sheet-dice');
  await dice.getByText(SETTINGS, { exact: true }).click();
  const size = dice.getByLabel('Text size', { exact: true });
  await expect(size).toHaveValue('normal');
  expect(await rootSize(page)).toBe('16px');

  await size.selectOption({ label: 'Larger' });
  expect(await rootSize(page)).toBe('18px');
  await size.selectOption({ label: 'Largest' });
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'larger');
  expect(await rootSize(page)).toBe('20px');
  // The page still fits its screen: nothing runs off sideways, the dock holds its buttons.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expectDockFits(page);
  await expectAccessible(page, 'the Dice sheet at the largest text');

  // Kept in this browser: the page opens at that size, before anyone has signed in.
  await page.reload();
  await expect(page.getByLabel('Access token', { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'larger');
  expect(await rootSize(page)).toBe('20px');
  await expectAccessible(page, 'the start page at the largest text');

  // The same choice is on the first page of "How to play", where a newcomer reads first.
  await enterWorld(page, TOKENS.player, campaignOf());
  await page.getByRole('button', { name: 'How to play' }).first().click();
  const guide = page.getByRole('dialog', { name: 'How to play' });
  await expect(guide).toContainText('If the words are small, make them larger here');
  const inGuide = guide.getByLabel('Text size', { exact: true });
  await expect(inGuide).toHaveValue('larger');
  await expectAccessible(page, 'the guide’s first page at the largest text');
  // And back: the normal size leaves no mark on the page.
  await inGuide.selectOption({ label: 'Normal size' });
  await expect(page.locator('html')).not.toHaveAttribute('data-text-size');
  expect(await rootSize(page)).toBe('16px');
  await guide.getByRole('button', { name: 'Close the guide', exact: true }).click();
  await openSheet(page, 'Dice');
  await dice.getByText(SETTINGS, { exact: true }).click();
  await expect(size).toHaveValue('normal');
});

test('a player silences their dice and the DM still receives the roll with their own sound setting', async ({
  browser,
}) => {
  const campaign = campaignOf();
  const player = await freshPage(browser);
  const dm = await freshPage(browser);
  await enterWorld(dm, TOKENS.dm, campaign);
  await enterWorld(player, TOKENS.player, campaign);
  for (const page of [dm, player]) {
    await openSheet(page, 'Dice');
    await expect(page.getByRole('group', { name: 'Without words' })).toHaveCount(0);
    await page.locator('#sheet-dice').getByText(SETTINGS, { exact: true }).click();
  }
  const dice = player.locator('#sheet-dice');
  const sound = dice.getByRole('checkbox', { name: 'Sound of the dice', exact: true });
  await sound.uncheck();
  await expect(sound).not.toBeChecked();
  await expect(
    dm.locator('#sheet-dice').getByRole('checkbox', { name: 'Sound of the dice', exact: true }),
  ).toBeChecked();
  await dice.getByRole('button', { name: 'Add a d20', exact: true }).click();
  await dice.getByRole('button', { name: 'Roll', exact: true }).click();
  await expect(dm.locator('#sheet-dice .dice-log-entry').first()).toContainText(
    'Elowen Starwhisper',
    WAIT,
  );
  await expectAccessible(player, 'the player’s physical-table Dice sheet');
});

test('the DM is reminded of a break; the break pauses the game and the table comes back', async ({
  browser,
  request,
}) => {
  test.setTimeout(180_000);
  const campaign = campaignOf();
  const lobby = (await (
    await request.get(`${API}/campaigns/${campaign}/lobby?perspective=DM`, { headers: asDm })
  ).json()) as { session: { sessionId: string } | null };
  const sessionId = lobby.session?.sessionId ?? '';
  expect(sessionId).not.toBe('');

  // This browser has counted an hour of play all but a second, two seconds ago (the count itself
  // is `break-timer.test.ts`'s): the reminder is due the moment the DM asks for it.
  const dm = await freshPage(browser);
  await dm.addInitScript(
    ([key, id]) => {
      if (window.localStorage.getItem(key) !== null) return;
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
  const player = await freshPage(browser);
  await enterWorld(dm, TOKENS.dm, campaign);
  await enterWorld(player, TOKENS.player, campaign);

  // Off until the DM asks: nothing is offered, however long the table has played.
  const ask = dm.getByRole('region', { name: 'Time for a break?', exact: true });
  await openSheet(dm, 'Session');
  const sheet = dm.locator('#sheet-session');
  const choice = sheet.getByLabel('Remind me to take a break', { exact: true });
  await expect(choice).toHaveValue('0');
  await expect(ask).toHaveCount(0);
  await choice.selectOption({ label: 'After 60 minutes of play' });
  await expect(ask).toContainText('60 minutes at the table. Time for a break?', WAIT);
  await expectAccessible(dm, 'the Session sheet with the break reminder');

  // The DM takes the break ("In 15 minutes" is `break-timer.test.ts`'s). It is the pause: this
  // server has no table's screen to tell, and the card says only what happened.
  await ask.getByRole('button', { name: 'Take a break', exact: true }).click();
  const resting = dm.getByRole('region', { name: 'Break', exact: true });
  await expect(resting).toHaveText(/^A break\. The game is paused\.\s*Back to the game$/, WAIT);
  await expect(resting).toBeFocused();
  await expect(player.getByText(PAUSED)).toBeVisible(WAIT);
  await expect(sheet.getByRole('button', { name: 'Resume the game', exact: true })).toBeVisible(
    WAIT,
  );
  await expect(sheet.getByRole('alert')).toHaveCount(0);

  // A reload keeps the break: the DM's own screen still knows how to come back.
  await dm.reload();
  await enterWorld(dm, TOKENS.dm, campaign);
  await expect(resting).toBeVisible(WAIT);
  await resting.getByRole('button', { name: 'Back to the game', exact: true }).click();
  await expect(resting).toHaveCount(0, WAIT);
  // The card is gone: its last word stays a moment where it was, and holds the focus.
  const said = dm.locator('.break-said');
  await expect(said).toHaveText('The game is on again.');
  await expect(said).toBeFocused();
  await expect(player.getByText(PAUSED)).toBeHidden(WAIT);
  // The count starts again: nothing is offered.
  await expect(ask).toHaveCount(0);
  await openSheet(dm, 'Session');
  await expect(sheet.getByRole('button', { name: 'Pause the game', exact: true })).toBeVisible(
    WAIT,
  );
});
