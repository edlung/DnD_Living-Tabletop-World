import { expect, test } from '@playwright/test';

import { expectAccessible } from './support/axe.ts';
import { closePages, freshPage } from './support/pages.ts';
import { openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN, WORDS, joinAsDm } from './support/sign-in.ts';

// Every page of the journey closes with it (`support/pages.ts` says why).
test.afterEach(closePages);

/**
 * The DM chooses a known location for the television. The illustration fits the screen and an
 * older client cannot replace it with a free-text story.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const LIVE = { timeout: 20_000 };
const SPACED_CODE = /^[A-HJKMNP-Z2-9]{4} [A-HJKMNP-Z2-9]{4}$/;
const LINES = 'The road bends north.\nThe lanterns of Ravenford fall behind you.';

test('only the selected illustration reaches the TV during narration', async ({ browser }) => {
  test.setTimeout(180_000);
  const tv = await freshPage(browser, { viewport: { width: 1280, height: 720 } });
  await tv.goto('/display');
  const code = tv.locator('.display-code');
  await expect(code).toHaveText(SPACED_CODE, LIVE);
  const dm = await freshPage(browser);
  await joinAsDm(dm, SIGN_IN_CAMPAIGNS.storyCast);
  await openSheet(dm, 'Table screen');
  const screen = dm.locator('#sheet-screen');
  await screen.getByLabel('The screen’s code', { exact: true }).fill(await code.innerText());
  await screen.getByRole('button', { name: 'Pair', exact: true }).click();
  await expect(tv.locator('.display-cast')).toBeVisible(LIVE);

  const location = screen.getByLabel('Illustrated location', { exact: true });
  await location.selectOption({ label: 'North Gate' });
  const scene = tv.getByRole('region', { name: 'North Gate', exact: true });
  await expect(scene.getByRole('heading', { level: 1 })).toBeVisible(LIVE);
  const art = scene.locator('img.display-art');
  await expect(art).toBeVisible();
  const box = await art.boundingBox();
  expect(box?.width).toBe(1280);
  expect(box?.height).toBe(720);
  await expectAccessible(tv, 'the illustrated location on the television');

  // Older clients cannot publish a passage through the physical table’s cast endpoint.
  const result = await dm.request.post(
    '/api/campaigns/' + SIGN_IN_CAMPAIGNS.storyCast + '/display/cast',
    {
      data: { cast: { kind: 'story', text: LINES } },
      headers: { origin: SIGN_IN_ORIGIN },
    },
  );
  expect(result.status()).toBe(400);
  await expect(scene).toBeVisible();
  await expect(tv.locator('main')).not.toContainText(LINES);
  await location.selectOption('');
  await expect(tv.getByRole('heading', { level: 1, name: 'Market Square' })).toBeVisible(LIVE);
});

test('мастер выбирает иллюстрацию места по-русски', async ({ browser }) => {
  test.setTimeout(120_000);
  // The sign-in screen speaks the browser's language; the table, the campaign's.
  const dm = await freshPage(browser, { locale: 'ru-RU' });
  await joinAsDm(dm, SIGN_IN_CAMPAIGNS.storyCastRu, 0, WORDS.ru);
  await openSheet(dm, 'Экран стола');
  const place = dm.getByLabel('Иллюстрация места', { exact: true });
  await place.selectOption({ index: 1 });
  await expect(place).not.toHaveValue('');
  await expect(dm.locator('#sheet-screen')).toContainText('С началом боя появится поле');
  await expectAccessible(dm, 'выбор иллюстрации для телевизора');
});
