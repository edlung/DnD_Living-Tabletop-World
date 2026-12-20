import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1730: a class the DM gives a hero reaches the hero's open phone over the relay —
 * said once, the card drawn again with it — and the book's own class takes it back the same way.
 */
test('a phone already open follows the class the DM gives its hero', async ({ page, browser }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const finn = () => page.locator('.hero-page', { hasText: 'Финн' }).first();
  const link = (await finn().locator('svg.qr').getAttribute('data-link')) ?? '';

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.hero-name-plate')).toContainText('Воин, 3 уровень');
  await expect(phone.locator('.player-level .level-led')).toHaveText('ведёт мастер', {
    timeout: 15_000,
  });

  await finn().getByRole('button', { name: 'Класс героя: изменить' }).click();
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Бард/ })
    .click();
  await expect(phone.locator('.hero-name-plate')).toContainText('Бард, 3 уровень', {
    timeout: 15_000,
  });
  await expect(phone.locator('.keep-note')).toContainText('Мастер дал герою класс: Бард.');
  await expect(phone.locator('[data-feature="bardic-inspiration"]')).toBeVisible();
  // The phone keeps it: opened again by the same code, the card is the Bard's.
  await phone.reload();
  await expect(phone.locator('.hero-name-plate')).toContainText('Бард, 3 уровень');

  await finn().getByRole('button', { name: 'Класс героя: изменить' }).click();
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Воин/ })
    .click();
  await expect(phone.locator('.hero-name-plate')).toContainText('Воин, 3 уровень', {
    timeout: 15_000,
  });
  await context.close();
});
