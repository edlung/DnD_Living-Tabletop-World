import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1590: handing the heroes out. The DM's Heroes page says whose phone is there; two
 * phones that opened one hero are said to the DM and to both phones; a player's device lists «Мои
 * герои» on its shelf, so a closed card is found again without the DM's code.
 */
test('the Heroes page says whose phone is there, and two phones on one hero are warned', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const first = page.locator('.hero-page').first();
  const seat = first.locator('.hero-seat');
  await expect(seat).toHaveText('Телефон игрока не на связи');
  // The code is large enough to read without «Показать крупно».
  const code = await first.locator('.handoff .qr').boundingBox();
  expect(code?.width).toBeGreaterThanOrEqual(200);

  const link = (await first.locator('svg.qr').getAttribute('data-link')) ?? '';
  const name = (await first.locator('h3').textContent()) ?? '';
  const open = async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const phone = await context.newPage();
    await phone.goto(`/${link.slice(link.indexOf('#'))}`);
    await waitForLinkedPhone(phone);
    return { context, phone };
  };
  const one = await open();
  await expect(seat).toHaveText('Телефон игрока на связи', { timeout: 10_000 });
  await expect(one.phone.locator('.hand-notice')).toBeHidden();

  const two = await open();
  await expect(seat).toHaveText('Героя открыли два телефона', { timeout: 10_000 });
  await expect(page.locator('.toast').last()).toContainText(`Героя «${name}» открыли два телефона`);
  for (const { phone } of [one, two])
    await expect(phone.locator('.hand-notice')).toContainText(
      'Этого героя открыл ещё один телефон',
      { timeout: 10_000 },
    );
  await one.context.close();
  await two.context.close();
});

test('a player’s device keeps «Мои герои» on its shelf', async ({ page }) => {
  await page.goto('/#start');
  await expect(page.locator('.my-heroes')).toHaveCount(0);
  await page.goto('/#player-lighthouse-tess');
  await expect(page.locator('.player .vitals')).toBeVisible();
  await page.goto('/#player-lighthouse-finn');
  // Finn's own card, not Tess's still on the screen while the book loads.
  await expect(page.locator('.player .hero-name-plate h1')).toContainText('Финн');

  await page.goto('/#start');
  const mine = page.locator('.my-heroes li');
  await expect(mine).toHaveCount(2);
  // The hero opened last stands first, with its book.
  await expect(mine.first()).toContainText('Финн Меднолист');
  await expect(mine.first()).toContainText('Маяк Между Ветрами');
  await mine.nth(1).locator('.my-hero').click();
  await expect(page.locator('.hero-name-plate h1')).toHaveText('Тэс Быстрый Стежок');

  await page.goto('/#start');
  await page
    .locator('.my-heroes li')
    .last()
    .getByRole('button', { name: /^Убрать из списка/ })
    .click();
  await expect(page.locator('.my-heroes li')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.my-heroes li')).toHaveCount(1);
});
