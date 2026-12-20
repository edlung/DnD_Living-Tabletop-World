import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1440 (ADR 0088): the table's book keeps a copy of a hero's state from the player's
 * phone and gives it back to a phone that has nothing — a new phone, or a browser that cleared the
 * site. The hero's page in the book says what it holds; «Забыть копию» drops it.
 */
test('the book keeps a hero’s state from the phone and gives it back to a phone with nothing', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const heroPage = page.locator('.hero-page').first();
  const link = (await heroPage.locator('svg.qr').getAttribute('data-link')) ?? '';
  const max = Number(await heroPage.locator('.hero-stats span b').nth(1).innerText());
  await expect(heroPage.locator('.hero-copy')).toHaveCount(0);

  const first = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await first.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  const foot = phone.locator('.keep-line');
  // Nothing of the player's yet: the book has no copy to hold.
  await waitForLinkedPhone(phone);
  for (let i = 0; i < 4; i += 1) await phone.getByRole('button', { name: 'Минус хит' }).click();
  await expect(phone.locator('.hp-now')).toHaveText(String(max - 4));
  await expect(foot).toHaveText('Копия героя хранится в книге мастера.', { timeout: 10_000 });
  await first.close();

  // The book's page says what it holds.
  await page.locator('.bookmark[data-part="world"]').click();
  await page.locator('.bookmark[data-part="heroes"]').click();
  await expect(heroPage.locator('.hero-copy')).toContainText(
    `хиты ${String(max - 4)} из ${String(max)}`,
  );

  // Another phone, with nothing kept: the hero comes back as it was left.
  const second = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const other = await second.newPage();
  await other.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(other.locator('.keep-note')).toContainText('Книга мастера вернула героя', {
    timeout: 15_000,
  });
  await expect(other.locator('.hp-now')).toHaveText(String(max - 4));
  await expect(other.locator('.keep-line')).toHaveText('Копия героя хранится в книге мастера.', {
    timeout: 10_000,
  });
  await other.locator('[data-keep-close]').click();
  await expect(other.locator('.keep-note')).toBeHidden();
  await second.close();

  await heroPage.getByRole('button', { name: 'Забыть копию' }).click();
  await expect(page.locator('.hero-page').first().locator('.hero-copy')).toHaveCount(0);
});
