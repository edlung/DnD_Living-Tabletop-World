import { expect, test, type Page } from '@playwright/test';

async function openEdition(page: Page, name: string) {
  const opened = page.context().waitForEvent('page');
  await page.locator('.is-editions').getByRole('link', { name, exact: true }).click();
  return opened;
}

test('the three-hero book, TV and player work separately from the shelf', async ({ page }) => {
  const errors: string[] = [];
  const playerScripts: string[] = [];
  page.context().on('weberror', (error) => errors.push(error.error().message));
  await page.goto('/');
  await expect(page.locator('.stand[href="#start-lighthouse"]')).toBeVisible();
  const dm = await openEdition(page, 'Стол мастера');
  await expect(dm.getByRole('heading', { name: 'Ваш стол на празднике' })).toBeVisible();
  await dm.getByRole('button', { name: /^Экран стола/ }).click();
  await dm.locator('[data-kind="place"]').click();
  const projecting = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Показать на ТВ', exact: true }).click();
  const tv = await projecting;
  await expect(tv.locator('#frame')).toContainText('Фонарная Гавань');
  await tv.close();
  await dm.close();

  page.context().on('request', (r) => {
    if (r.resourceType() === 'script') playerScripts.push(new URL(r.url()).pathname);
  });
  const player = await openEdition(page, 'Лист игрока');
  await expect(player.getByRole('button', { name: 'Кубики', exact: true })).toBeVisible();
  expect(playerScripts).toContain('/lighthouse/data/player-heroes.generated.js');
  expect(playerScripts.join(' ')).not.toMatch(/dm-book|cast\.generated|materials\.generated/);
  await player.close();
  expect(errors).toEqual([]);

  await page.setViewportSize({ width: 360, height: 780 });
  await page.locator('.is-editions summary').click();
  await expect(page.locator('.is-editions [download]')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('illustrated books are linked and optional files stay out of the first download', async ({
  page,
  request,
}) => {
  const worker = await request.get('/sw.js');
  expect(await worker.text()).not.toMatch(/"\.\/(?:illustrated|downloads|lighthouse)\//);
  await page.goto('/');
  const books = await openEdition(page, 'Открыть');
  await expect(books.locator('a.cover')).toHaveCount(55);
  await books.locator('a[href="lighthouse.html"]').click();
  await expect(books.locator('h1')).toContainText('Маяк Между Ветрами');
  await books.locator('a[href="../lighthouse/guide.html"]').click();
  await expect(books.locator('body')).toContainText('Личные истории и развилки');
});
