import { expect, type Page } from '@playwright/test';

/** The catalogue fills the shelf above this disclosure. Open it once the tiles have their places. */
export async function openTableCode(page: Page) {
  await expect(page.locator('.shelf-book[data-book="lighthouse"]')).toBeVisible();
  // Each shipped tile gains its offline control asynchronously, changing the shelf height.
  await expect(page.locator('.shelf-book:not(:has([data-remove])) .book-keep:empty')).toHaveCount(
    0,
  );
  const block = page.locator('.shelf-code');
  await block.locator('summary').click();
  await expect(block).toHaveAttribute('open', '');
  return block;
}
