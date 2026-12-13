import { expect, test, type Page } from '@playwright/test';

import { expectAccessible } from './support/axe.ts';
import { closePages, freshPage } from './support/pages.ts';
import { openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN, WORDS, joinAsDm } from './support/sign-in.ts';

// Every page of the journey closes with it (`support/pages.ts` says why).
test.afterEach(closePages);

/**
 * A sound saved with a known location follows its illustration to the TV. The DM can override
 * the sound in Session. The second journey covers the Russian controls.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const LIVE = { timeout: 20_000 };
const SPACED_CODE = /^[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}$/;
const sound = (page: Page) => page.locator('.table-sound');

test('showing a place switches its sound on, and the DM’s choice still stands after', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const campaign = SIGN_IN_CAMPAIGNS.placeSound;

  // The TV waits with its code; the DM pairs it and turns its sound on.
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
  await expect(tv.locator('.display-cast')).toBeVisible(LIVE);
  await tv.getByRole('button', { name: 'Sound on', exact: true }).click();
  await expect(sound(tv)).toHaveAttribute('data-sound', 'on');

  const location = screen.getByLabel('Illustrated location', { exact: true });
  const gate = await location
    .getByRole('option', { name: 'North Gate', exact: true })
    .getAttribute('value');
  if (!gate) throw new Error('North Gate is missing from the known locations');
  const preset = '/api/campaigns/' + campaign + '/dm/place-sounds/' + encodeURIComponent(gate);
  const change = (ambience: string | null) =>
    dm.request.post(preset, {
      data: { ambience, trackId: null },
      headers: { origin: SIGN_IN_ORIGIN },
    });
  expect((await change('rain')).status()).toBe(204);
  await location.selectOption(gate);
  await expect(tv.getByRole('heading', { name: 'North Gate', exact: true })).toBeVisible(LIVE);
  await expect(sound(tv)).toHaveAttribute('data-ambience', 'rain', LIVE);
  await expect(screen.locator('.screen-sounded')).toContainText(
    'Showing the place changed the table’s sound: ambience.',
  );

  await openSheet(dm, 'Session');
  const choice = dm.getByLabel('The table’s sound', { exact: true });
  await expect(choice).toHaveValue('rain');
  await choice.selectOption({ label: 'Night' });
  await expect(sound(tv)).toHaveAttribute('data-ambience', 'night', LIVE);

  await openSheet(dm, 'Table screen');
  await location.selectOption('');
  await expect(tv.getByRole('heading', { name: 'Market Square' })).toBeVisible(LIVE);
  expect((await change(null)).status()).toBe(204);
  await location.selectOption(gate);
  await expect(tv.getByRole('heading', { name: 'North Gate' })).toBeVisible(LIVE);
  await expect(sound(tv)).toHaveAttribute('data-ambience', 'night');
});

test('по-русски: звук места в форме показа', async ({ browser }) => {
  test.setTimeout(120_000);
  // The sign-in screen speaks the browser's language; the table, the campaign's.
  const dm = await freshPage(browser, { locale: 'ru-RU' });
  await joinAsDm(dm, SIGN_IN_CAMPAIGNS.placeSoundRu, 0, WORDS.ru);
  await openSheet(dm, 'Экран стола');
  const location = dm.getByLabel('Иллюстрация места', { exact: true });
  await location.selectOption({ index: 1 });
  await expect(location).not.toHaveValue('');
  await openSheet(dm, 'Сессия');
  const soundChoice = dm.locator('#sheet-session').getByLabel('Звук стола', { exact: true });
  await soundChoice.selectOption('rain');
  await expect(soundChoice).toHaveValue('rain');
  await expectAccessible(dm, 'выбор звука для очной игры');
});
