import { expect, test, type Page } from '@playwright/test';

/**
 * LTW Player carries the table's page and scans heroes' codes with its own camera. A stand-in for
 * the shell's `ltwNative` (the Player app's features) records what the shelf posts.
 */
async function asPlayer(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const posts: unknown[] = [];
    Object.defineProperty(window, '__posts', { value: posts });
    Object.defineProperty(window, 'ltwNative', {
      value: Object.freeze({
        version: 1,
        platform: 'android',
        app: 'player',
        features: Object.freeze(['haptics', 'awake', 'scan', 'back']),
        post: (message: unknown) => {
          posts.push(message);
        },
      }),
    });
  });
}
const posted = (page: Page) =>
  page.evaluate(() => (window as unknown as { __posts: unknown[] }).__posts);
/** The book taken from the shelf, open at its title page. */
const takeBook = async (page: Page): Promise<void> => {
  await page.locator('.case-row a[href="#start-lighthouse"]').click();
  await expect(page.getByRole('heading', { name: 'Маяк Между Ветрами' })).toBeVisible();
};

test('LTW Player’s shelf scans a hero’s code and opens only players’ sheets', async ({ page }) => {
  await asPlayer(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Навести камеру на код' }).click();
  await expect.poll(() => posted(page)).toEqual([{ type: 'scan' }]);

  await takeBook(page);
  const title = page.locator('.title-leaf');
  await expect(title.getByRole('button', { name: 'Вести вечер' })).toHaveCount(0);
  await expect(title.getByRole('button', { name: 'Стол на телевизор' })).toHaveCount(0);
  await expect(title.getByText('Начать для другой группы')).toHaveCount(0);
  await title.getByRole('link', { name: 'Финн Меднолист' }).click();
  await expect(page.locator('.p-name h1')).toHaveText('Финн Меднолист');

  // A hero that was opened once waits on the shelf, with the camera beside it for another one.
  await page.goto('/#start');
  await expect(page.locator('.is-mine h2')).toHaveText('Финн Меднолист');
  await page.getByRole('button', { name: 'Код другого героя' }).click();
  await expect.poll(() => posted(page)).toEqual([{ type: 'scan' }, { type: 'scan' }]);
});

test('in a browser the shelf has no camera, and a book opens for the master and the table', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible();
  await expect(page.locator('[data-act="scan"]')).toHaveCount(0);
  await takeBook(page);
  await expect(page.getByRole('button', { name: 'Стол на телевизор' })).toBeVisible();
  await page.getByRole('button', { name: 'Вести вечер' }).click();
  await expect(page).toHaveURL(/#dm-lighthouse$/);
  await expect(page.locator('.bk')).toBeVisible();
});
