import { expect, test, type Page } from '@playwright/test';

import { linkedPhone, openHero, sheetPage } from './hero-phone.ts';
import { heroCode, openBook, press, tab } from './the-book.ts';

/**
 * The master's book keeps a copy of a hero's state from the player's phone (ADR 0088) and gives it
 * back to a phone that has nothing — a new phone, or a browser that cleared the site. The hero's
 * page says what it holds; «Забыть копию» drops it.
 */
const hurt = async (phone: Page, amount: number): Promise<void> => {
  await phone.locator('.vial').click();
  const sheet = phone.getByRole('dialog', { name: /Хиты/ });
  await sheet.locator(`[data-p="key"][data-key="${String(amount)}"]`).click();
  await sheet.locator('[data-p="hp-apply"][data-kind="damage"]').click();
  await expect(sheet).toHaveCount(0);
};
const KEPT = 'Копия героя хранится в книге мастера.';

test('the book keeps a hero’s state from the phone and gives it back to a phone with nothing', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  const code = await heroCode(page);
  const hits = page.locator('.leaf.l [data-hp-of="finn"]');
  const max = Number(await hits.locator('b').innerText());
  const copy = page.locator('.leaf.r .hero-copy');
  await expect(copy).toHaveCount(0);

  // Nothing of the player's yet: the book has no copy to hold.
  const phone = await linkedPhone(browser, code);
  await hurt(phone, 4);
  await expect(phone.locator('.hp-now')).toHaveText(String(max - 4));
  await sheetPage(phone, 'diary');
  await expect(phone.locator('.keep-line')).toHaveText(KEPT, { timeout: 10_000 });
  await phone.context().close();

  // The book's page says what it holds.
  await tab(page, 'world');
  await tab(page, 'heroes');
  await expect(copy).toContainText(`хиты ${String(max - 4)} из ${String(max)}`);
  await expect(hits.locator('b')).toHaveText(`${String(max - 4)} / ${String(max)}`);

  // Another phone, with nothing kept: the hero comes back as it was left.
  const other = await linkedPhone(browser, code);
  await expect(other.locator('.keep-note')).toContainText('Книга мастера вернула героя', {
    timeout: 15_000,
  });
  await expect(other.locator('.hp-now')).toHaveText(String(max - 4));
  await sheetPage(other, 'diary');
  await expect(other.locator('.keep-line')).toHaveText(KEPT, { timeout: 10_000 });
  await other.locator('[data-keep-close]').click();
  await expect(other.locator('.keep-note')).toBeHidden();
  await other.context().close();

  await press(page, '[data-act="copy-forget"]');
  await expect(copy).toHaveCount(0);
  await expect(hits.locator('b')).toHaveText(String(max));
  expect(errors).toEqual([]);
});
