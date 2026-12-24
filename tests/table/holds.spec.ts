import { expect, test, type Page } from '@playwright/test';

import { keptVersion, missingDress, onDemandBook, waitForOfflineWorker } from './offline-book.ts';
import { still } from './the-book.ts';

/**
 * The evening holds when the network does not: a book the device did not keep says why it will not
 * open instead of waiting for ever, and the shelf marks it; a book the master opens with a network
 * is kept for the next time.
 */
async function withFarBook(page: Page): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    await route.fulfill({ json: [first, { ...first, id: 'far-book', title: 'Дальняя книга' }] });
  });
}

const goTo = (page: Page, hash: string) =>
  page.evaluate((to) => {
    location.hash = to;
  }, hash);

test.describe('without a network', () => {
  // The page's own requests, not a worker's cache: a book that was never kept.
  test.use({ serviceWorkers: 'block' });

  test('a book the device did not keep says why it will not open', async ({ page, context }) => {
    await withFarBook(page);
    await page.goto('/');
    const standing = page.locator('.boards .stand');
    await expect(standing).toHaveCount(2);
    await context.setOffline(true);
    await goTo(page, '#dm-far-book');
    const said = page.getByRole('alert');
    await expect(said).toContainText('Книга не открылась');
    await expect(said).toContainText('нет сети, а эта книга не сохранена');
    await expect(said).toContainText('Когда будет интернет');
    // A player is told the way that needs no book.
    await goTo(page, '#player-far-book');
    await expect(said).toContainText('QR-код героя');
    await said.getByRole('link', { name: 'К полке' }).click();
    await expect(standing).toHaveCount(2);
  });

  test('the advice for the next time names the button as it is called', async ({
    page,
    context,
    request,
  }) => {
    await onDemandBook(page, request);
    await withFarBook(page);
    await page.goto('/#start-lighthouse');
    const button = await page.locator('.title-keep [data-act="keep"]').innerText();
    await context.setOffline(true);
    await goTo(page, '#dm-far-book');
    await expect(page.getByRole('alert')).toContainText(button.trim());
  });
});

test('the shelf marks the books that will not open while there is no network', async ({
  page,
  context,
}) => {
  await withFarBook(page);
  await page.goto('/');
  const far = page.locator('.stand[href="#start-far-book"]');
  const near = page.locator('.stand[href="#start-lighthouse"]');
  await expect(far).toBeVisible();
  await waitForOfflineWorker(page);
  await expect(far).not.toHaveClass(/is-away/);
  await context.setOffline(true);
  await expect(far).toHaveClass(/is-away/);
  await expect(far.locator('small')).toHaveText('нужна сеть');
  await expect(far.locator('small')).toHaveCSS('opacity', '1');
  await expect(near).not.toHaveClass(/is-away/);
  await context.setOffline(false);
  await expect(far).not.toHaveClass(/is-away/);
});

test('an automatically kept book opens again without a network', async ({
  page,
  context,
  request,
}) => {
  const book = await onDemandBook(page, request);
  await page.goto(`/#start-${book.id}`);
  const said = page.locator('.title-keep');
  await expect(said.locator('[data-act="keep"]')).toBeVisible();
  await waitForOfflineWorker(page);
  // Nothing is pressed for it: the book was opened, and that is enough.
  await page.locator('.ways [data-act="dm"]').click();
  await expect(page.locator('.bk')).toBeVisible();
  await expect.poll(() => keptVersion(page, book.id), { timeout: 45_000 }).toBe(book.version);
  await expect.poll(() => missingDress(page, book.id), { timeout: 45_000 }).toEqual([]);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.bk')).toBeVisible();
  await still(page);
  await page.locator('.leaf.l .run a[href="#start"]').click();
  const stand = page.locator(`.stand[href="#start-${book.id}"]`);
  await expect(stand).not.toHaveClass(/is-away/);
  await stand.click();
  await expect(said).toContainText('Открывается и без интернета');
});
