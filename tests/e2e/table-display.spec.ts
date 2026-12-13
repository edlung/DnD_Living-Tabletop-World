import { expect, type Browser, type Page } from '@playwright/test';

import boundary from '../../fixtures/ravenford/knowledge-boundary.json' with { type: 'json' };
import { expectAccessible } from './support/axe.ts';
import { test } from './support/journey.ts';
import { isLiveStream } from './support/session.ts';
import { openSheet, sceneRegion } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN, WORDS, joinAsDm, takeSeat } from './support/sign-in.ts';

/**
 * The DM pairs a TV by code and casts a place known to the party. Two players take open seats
 * from the DM’s link and code. The television receives the party view and can be unpaired.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const words = WORDS.en;
/** Live and multi-browser steps get the time a hosted runner needs (tests/e2e/AGENTS.md). */
const LIVE = { timeout: 15_000 };
const SPACED_CODE = /^[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}$/;
const SECRET_PLACE = 'Abandoned Caravan Site';

const screenSheet = (page: Page) => page.locator('#sheet-screen');
const players = (page: Page) => page.locator('#sheet-players');
const shown = (tv: Page) => tv.locator('main.display');

async function freshPage(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}

/** The code a screen shows, as someone reads it off the screen (four, a space, four). */
async function codeOn(tv: Page): Promise<string> {
  const code = tv.locator('.display-code');
  await expect(code).toHaveText(SPACED_CODE, LIVE);
  return code.innerText();
}

/** Everything the screen received, live stream aside: the party's view and nothing more. */
function collectBodies(page: Page): () => Promise<string> {
  const bodies: Promise<string>[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.startsWith('/api/') && !isLiveStream(response)) {
      bodies.push(response.text().catch(() => ''));
    }
  });
  return async () => (await Promise.all(bodies)).join('\n');
}

test('a TV pairs by its code, shows what the DM casts, and the table joins by its link', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const campaign = SIGN_IN_CAMPAIGNS.display;

  // The TV opens the table's screen: a code to type on the DM's screen.
  const tv = await freshPage(browser);
  const received = collectBodies(tv);
  await tv.goto('/display');
  await expect(tv.getByRole('heading', { name: 'The table’s screen', exact: true })).toBeVisible();
  const code = await codeOn(tv);
  await expectAccessible(tv, 'the screen waiting to pair');

  // The DM pairs it on the Table screen sheet, typing the code as people do: lower case.
  const dm = await freshPage(browser);
  await joinAsDm(dm, campaign);
  await openSheet(dm, 'Table screen');
  const sheet = screenSheet(dm);
  await sheet.getByLabel('The screen’s code', { exact: true }).fill('ZZZZ 2222');
  await sheet.getByLabel('Its name (optional)', { exact: true }).fill('Living room');
  await sheet.getByRole('button', { name: 'Pair', exact: true }).click();
  await expect(sheet.getByRole('alert')).toHaveText(
    'No screen is waiting with that code. Check it, or let the screen show a new one.',
  );
  await sheet.getByLabel('The screen’s code', { exact: true }).fill(code.toLowerCase());
  await sheet.getByRole('button', { name: 'Pair', exact: true }).click();
  await expect(sheet.getByRole('status')).toHaveText(
    'The screen is paired: it shows what you choose below.',
  );
  await expect(sheet).toContainText('Paired screens: 1 of 4');
  await expect(
    sheet.getByRole('button', { name: 'Unpair: Living room', exact: true }),
  ).toBeVisible();
  await expectAccessible(dm, 'the Table screen sheet');

  // The paired TV shows where the party is, then another location the DM selects.
  await expect(shown(tv)).toHaveAttribute('data-cast', 'scene', LIVE);
  await expect(tv.getByText('Living room', { exact: true })).toBeVisible();
  const location = sheet.getByLabel('Illustrated location', { exact: true });
  await location.selectOption({ label: 'North Gate' });
  await expect(tv.getByRole('heading', { level: 1, name: 'North Gate' })).toBeVisible(LIVE);
  await expect(location.getByRole('option', { name: SECRET_PLACE })).toHaveCount(0);
  await expect(shown(tv)).not.toContainText(SECRET_PLACE);
  await expectAccessible(tv, 'a known location on the screen');

  // The DM opens the table link (shown once, with its QR code) and shares it from the Players sheet.
  await openSheet(dm, words.players);
  await players(dm).getByRole('button', { name: 'Open the table link', exact: true }).click();
  const linkField = players(dm).getByLabel('Table link', { exact: true });
  await expect(linkField).toHaveValue(/^http:\/\/127\.0\.0\.1:4312\/table#[A-Za-z0-9_-]{43}$/);
  await expect(
    players(dm).getByRole('img', { name: 'QR code of the table link', exact: true }),
  ).toBeVisible();
  const link = await linkField.inputValue();
  const details = players(dm).getByText(/Show it at the table only:.*Code:/);
  await expect(details).toBeVisible();
  const tableCode = (await details.innerText()).match(/[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}/)?.[0];
  if (!tableCode) throw new Error('The DM has no code for the table');
  await expect(tv.locator('.qr-code, .display-code')).toHaveCount(0);

  // One person scans the QR code: the table's free seats, and one press on a hero sits them down
  // in this browser — no login, no second page (ADR 0073 §7).
  const phone = await freshPage(browser);
  await phone.goto(link);
  expect(phone.url()).toBe(`${SIGN_IN_ORIGIN}/`);
  const seats = phone.getByRole('region', { name: 'Choose your hero' });
  await expect(
    seats.getByRole('button', { name: 'Play Tamsin Quickfoot', exact: true }),
  ).toBeVisible();
  await expect(seats).toContainText(
    'Press a hero to sit down and play on this device. Nothing to remember.',
  );
  await expectAccessible(phone, 'the table’s free seats');
  await seats.getByRole('button', { name: 'Play Tamsin Quickfoot', exact: true }).click();
  // The press itself sat them down: the world is the next thing they see.
  await expect(sceneRegion(phone)).toBeVisible(LIVE);

  // Another types the code from the DM’s sheet; the seat just taken is no longer offered.
  const tablet = await freshPage(browser);
  await tablet.goto('/table');
  await tablet.getByLabel('Table code', { exact: true }).fill(tableCode);
  await tablet.getByRole('button', { name: 'Find the table', exact: true }).click();
  const offered = tablet.getByRole('region', { name: 'Choose your hero' });
  await expect(
    offered.getByRole('button', { name: 'Play Maren Ashby', exact: true }),
  ).toBeVisible();
  await expect(offered.getByRole('button', { name: 'Play Tamsin Quickfoot' })).toHaveCount(0);
  // This one wants a login, to come back from another device: the usual join page follows.
  await offered
    .getByLabel('I have a login or want one — to come back from any device', { exact: true })
    .check();
  await expect(offered).toContainText('Press a hero: next you sign in or create a login.');
  // A device that sat down before finds its way back from the same page.
  await expect(offered.getByRole('link', { name: 'Open the table', exact: true })).toHaveAttribute(
    'href',
    '/',
  );
  await offered.getByRole('button', { name: 'Play Maren Ashby', exact: true }).click();
  await expect(tablet.getByLabel('Login', { exact: true })).toBeVisible(LIVE);
  await takeSeat(tablet);
  await expect(sceneRegion(tablet)).toBeVisible(LIVE);

  // The DM's Players sheet shows both seats taken through the link.
  await openSheet(dm, words.players);
  const status = players(dm).getByRole('region', { name: 'Table link: every free seat' });
  await expect(status.getByRole('listitem').filter({ hasText: 'Tamsin Quickfoot' })).toContainText(
    'Seat taken',
    LIVE,
  );
  await expect(status.getByRole('listitem').filter({ hasText: 'Maren Ashby' })).toContainText(
    'Seat taken',
  );

  // Tamsin receives her check on her own phone; the TV keeps the location.
  await openSheet(dm, 'Dice');
  const dice = dm.locator('#sheet-dice');
  await dice
    .getByLabel('Character', { exact: true })
    .last()
    .selectOption({ label: 'Tamsin Quickfoot' });
  await dice
    .getByLabel('Check', { exact: true })
    .last()
    .selectOption({ label: 'Dexterity saving throw' });
  await dice.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(tv.locator('.display-waiting-strip')).toHaveCount(0);
  await expect(tv.getByRole('heading', { level: 1, name: 'North Gate' })).toBeVisible();
  await expect(phone.locator('.asked-check')).toContainText('Dexterity saving throw', LIVE);
  await dice.getByRole('button', { name: 'Withdraw', exact: true }).click();
  await expect(
    dice.getByRole('listitem').filter({ hasText: 'Dexterity saving throw' }),
  ).toContainText('Withdrawn', LIVE);
  await expect(phone.locator('.asked-check')).toHaveCount(0, LIVE);

  // The screen read the party's view only: none of the DM's secrets reached it.
  const bodies = await received();
  for (const marker of boundary.forbiddenMarkers.PARTY) {
    expect(bodies, `the screen received ${marker}`).not.toContain(marker);
  }
  // It writes nothing, whatever it asks.
  const write = await tv.evaluate(
    (path) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cast: { kind: 'blank' } }),
      }).then((response) => response.status),
    `/api/campaigns/${campaign}/display/cast`,
  );
  expect(write).toBe(403);

  // Unpaired by the DM, the TV shows a new code to pair again.
  await openSheet(dm, 'Table screen');
  await sheet.getByRole('button', { name: 'Unpair: Living room', exact: true }).click();
  await expect(sheet).toContainText('No screen is paired yet.', LIVE);
  await expect(tv.getByRole('heading', { name: 'The table’s screen', exact: true })).toBeVisible(
    LIVE,
  );
  expect(await codeOn(tv)).not.toBe(code);
});
