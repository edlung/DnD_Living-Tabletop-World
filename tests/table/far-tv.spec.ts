import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1500 (ADR 0092): a TV on another device. The DM turns it on in the TV's menu and
 * gets the screen's address; another device opens it and follows the book over the relay — a
 * picture, a roll for the table, a fight without a number of hit points.
 */
test('another device opens the screen’s address and follows the book', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Телевизор: что видит стол' }).click();
  await page.getByRole('button', { name: 'Телевизор на другом устройстве' }).click();
  const slip = page.getByRole('dialog', { name: 'Телевизор на другом устройстве' });
  await expect(slip).toContainText('Сейчас выключено');
  await slip.getByRole('button', { name: 'Включить' }).click();
  const address = (await slip.locator('.far-address').innerText()).trim();
  expect(address).toMatch(/#tv-lighthouse~[A-Za-z0-9_-]{22}$/);
  await expect(slip.getByRole('status')).toHaveText('Пока ни один экран не открыл этот адрес.', {
    timeout: 20_000,
  });

  // Another device: its own browser, nothing shared with the DM's.
  const other = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const tv = await other.newPage();
  await tv.goto(address.slice(address.indexOf('/#')));
  await expect(tv.locator('.tv .tv-stage')).toBeVisible();
  await expect(slip.getByRole('status')).toHaveText('Экранов на связи: 1.', { timeout: 20_000 });
  await slip.getByRole('button', { name: 'Закрыть' }).first().click();

  // A picture the DM sends: the screen goes dark, then shows the book's cover again.
  await expect(tv.locator('.tv .tv-stage > :not(.is-leaving).tv-cover')).toBeVisible({
    timeout: 15_000,
  });
  await page.getByRole('button', { name: 'Телевизор: что видит стол' }).click();
  await page.getByRole('button', { name: 'Погасить экран' }).click();
  await expect(tv.locator('.tv .tv-stage > :not(.is-leaving).tv-black')).toBeVisible({
    timeout: 15_000,
  });
  await page.getByRole('button', { name: 'Телевизор: что видит стол' }).click();
  await page.getByRole('button', { name: 'Заставка кампании', exact: true }).click();
  await expect(tv.locator('.tv .tv-stage > :not(.is-leaving).tv-cover')).toBeVisible({
    timeout: 15_000,
  });

  // A fight: the figures stand on the far screen, and no number of hit points is there.
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  const figures = await page.locator('.faces li').count();
  await expect(tv.locator('.tv .tv-stage > :not(.is-leaving) .board [data-token]')).toHaveCount(
    figures,
    { timeout: 15_000 },
  );
  await expect(tv.locator('.tv')).not.toContainText(/\d+\s*\/\s*\d+/);
  await other.close();

  // Turned off: the book sends nothing more.
  await page.getByRole('button', { name: 'Телевизор: что видит стол' }).click();
  await page.getByRole('button', { name: 'Телевизор на другом устройстве' }).click();
  await slip.getByRole('button', { name: 'Выключить' }).click();
  await expect(slip).toContainText('Сейчас выключено');
});
