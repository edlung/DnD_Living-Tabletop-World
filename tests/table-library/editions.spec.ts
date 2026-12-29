import { expect, test, type Page } from '@playwright/test';

async function openEdition(page: Page, name: string) {
  const opened = page.context().waitForEvent('page');
  await page.locator('.is-editions').getByRole('link', { name, exact: true }).click();
  return opened;
}

test('the illustrated books are linked and stay out of the first download', async ({
  page,
  request,
}) => {
  const worker = await request.get('/sw.js');
  expect(await worker.text()).not.toMatch(/"\.\/illustrated\//);
  await page.goto('/');
  // One Lighthouse: the book of the shelf. The separate edition for three went on 2026-12-29.
  await expect(page.locator('.stand[href="#start-lighthouse"]')).toBeVisible();
  await expect(page.locator('a[href*="/lighthouse/"], a[download]')).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const books = await openEdition(page, 'Открыть');
  await expect(books.locator('a.cover')).toHaveCount(55);
  await books.locator('a[href="lighthouse.html"]').click();
  await expect(books.locator('h1')).toContainText('Маяк Между Ветрами');
  await books.locator('a[href="../lighthouse/guide.html"]').click();
  await expect(books.locator('body')).toContainText('Если партия изменила план');
});
