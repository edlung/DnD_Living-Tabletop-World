import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1490 (ADR 0091): the DM gives a hero the name its player chose, and the table's
 * level is the DM's. Both reach a player's phone over the relay while it is open, and ride in the
 * hero's QR code for a phone that opens later or has no link.
 */
test('the DM names a hero and leads the level; the phone follows', async ({ page, browser }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const heroPage = page.locator('.hero-page').first();
  const link = (await heroPage.locator('svg.qr').getAttribute('data-link')) ?? '';
  const own = ((await heroPage.locator('h3').textContent()) ?? '').trim();

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.hero-name-plate h1')).toHaveText(own);
  // The book's word comes soon after the card opens: the level is the DM's from then on.
  await expect(phone.locator('.player-level .level-led')).toHaveText('ведёт мастер', {
    timeout: 15_000,
  });
  await expect(phone.getByRole('button', { name: 'Уровень выше' })).toHaveCount(0);

  // A name: typed on the hero's page, shown there and on the phone.
  await heroPage.getByRole('button', { name: 'Имя героя: изменить' }).click();
  const slip = page.getByRole('dialog', { name: 'Имя героя' });
  await slip.getByRole('textbox').fill('Рыжая Борода');
  await slip.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.locator('.hero-page').first().locator('h3')).toContainText('Рыжая Борода');
  await expect(phone.locator('.hero-name-plate h1')).toHaveText('Рыжая Борода', {
    timeout: 15_000,
  });
  await expect(phone.locator('.keep-note')).toContainText('Имя героя за этим столом: Рыжая Борода');

  // The level: raised on the title page, followed by the phone.
  await page.locator('.bookmark[data-part="start"]').click();
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(phone.locator('.player-level b')).toHaveText('4', { timeout: 15_000 });
  await expect(phone.locator('.keep-note')).toContainText('Мастер ведёт уровень стола: теперь 4');
  await context.close();

  // A phone that opens later, with no book to hear: the QR code carries the name and the level.
  await page.locator('.bookmark[data-part="heroes"]').click();
  const named = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  expect(named).toMatch(/\.4\.[A-Za-z0-9_-]+~/);
  const later = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const other = await later.newPage();
  const code = named.slice(named.indexOf('#'), named.lastIndexOf('~'));
  await other.goto(`/${code}`);
  await expect(other.locator('.hero-name-plate h1')).toHaveText('Рыжая Борода');
  await expect(other.locator('.player-level b')).toHaveText('4');
  await expect(other.getByRole('button', { name: 'Уровень выше' })).toBeVisible();
  await later.close();

  // The book's own name comes back with one press.
  await page
    .locator('.hero-page')
    .first()
    .getByRole('button', { name: 'Имя героя: изменить' })
    .click();
  await page.getByRole('button', { name: 'Вернуть имя из книги' }).click();
  await expect(page.locator('.hero-page').first().locator('h3')).toContainText(own);
});
