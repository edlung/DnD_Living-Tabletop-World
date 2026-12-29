import { expect, test, type Page } from '@playwright/test';

import { tableOf } from './evening-steps.ts';
import { atLeast, openBook, seen, tab, tool } from './the-book.ts';

/**
 * Two groups lead one book on one device at the same moment: each keeps its own picture, its own
 * dice and its own TV, through a reload of both screens.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function newGroup(page: Page, name: string): Promise<void> {
  await page.goto('/#start-lighthouse');
  await page.locator('[data-k="group-new"] summary').click();
  await page.getByLabel('Как зовут новую группу').fill(name);
  await page.keyboard.press('Enter');
  await expect(
    page.locator('.title-groups li.on').filter({ hasText: name }).getByRole('button').first(),
  ).toHaveAttribute('aria-pressed', 'true');
}

test('two groups keep their own picture, dice and presence through a TV reload', async ({
  page,
  context,
}) => {
  // Four screens drawn at once by one machine.
  atLeast(150_000);
  const first = page;
  const second = await context.newPage();
  await newGroup(first, 'Первая группа');
  await openBook(first, 'lighthouse.1');
  await newGroup(second, 'Вторая группа');
  await openBook(second, 'lighthouse.2');
  const shut = (book: Page) => seen(book, '.glance').first();
  for (const book of [first, second]) await tab(book, 'journal');

  const a = await tableOf(first, 'lighthouse.1');
  await expect(shut(first)).not.toHaveClass(/is-shut/);
  await expect(shut(second)).toHaveClass(/is-shut/);
  const b = await tableOf(second, 'lighthouse.2');
  for (const tv of [a, b]) await tv.setViewportSize({ width: 640, height: 360 });
  await expect(shut(second)).not.toHaveClass(/is-shut/);

  const lay = async (book: Page, view: string) => {
    await tab(book, 'table');
    await book.locator(`.leaf.r [data-view*='"kind":"${view}"']`).click();
  };
  await lay(first, 'map');
  await lay(second, 'black');
  await expect(a.locator('.tv')).toHaveAttribute('data-view', 'map');
  await expect(b.locator('.tv')).toHaveAttribute('data-view', 'black');
  await a.reload();
  await b.reload();
  await expect(a.locator('.tv')).toHaveAttribute('data-view', 'map');
  await expect(b.locator('.tv')).toHaveAttribute('data-view', 'black');

  await tab(first, 'story');
  await tool(first, 'dice');
  await first.locator('.tray [data-die="20"]').click();
  await first.locator('.tray [data-where="table"]').click();
  await expect(a.locator('.tv-words .slip.num')).toBeVisible({ timeout: 45_000 });
  await expect(b.locator('.slip.num')).toHaveCount(0);
  await expect(b.locator('.tv-die[data-live]')).toHaveCount(0);
  await lay(second, 'cover');
  await expect(b.locator('.tv')).toHaveAttribute('data-view', 'cover');
  await expect(a.locator('.tv')).toHaveAttribute('data-view', 'map');
});
