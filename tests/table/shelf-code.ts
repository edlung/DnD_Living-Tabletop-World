import { expect, type Page } from '@playwright/test';

/** The drawer under the shelves with «Перенести на другое устройство» open: the table's code. */
export async function openTableCode(page: Page) {
  await page.goto('/#start-drawer');
  const block = page.locator('.drawer-sheet details[data-k="code"]');
  await expect(block).toBeVisible();
  if ((await block.getAttribute('open')) === null) await block.locator('summary').click();
  await expect(block).toHaveAttribute('open', '');
  return block;
}
