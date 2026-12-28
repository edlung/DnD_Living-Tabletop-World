import { expect, type Page } from '@playwright/test';

import { press, seen, tab } from './the-book.ts';

/**
 * How the journeys of an evening walk through the Master's Book: by the contents to a scene, by
 * «Дальше» through its steps, to the evening's last page, and the table of the same device beside.
 */
/** Opens a page of an evening from the contents: `opening`, a scene by its number, or `ending`. */
export async function toPage(
  page: Page,
  evening: number,
  at: number | 'opening' | 'ending',
): Promise<void> {
  await tab(page, 'contents');
  await press(page, `.toc [data-act="g-evening"][data-n="${String(evening)}"]`);
  const row =
    at === 'opening' ? ':first-child' : at === 'ending' ? ':last-child' : `:nth-child(${at + 1})`;
  await press(page, `.tocs li${row} button`);
  await expect(page.locator('.leaf.l .story')).toBeVisible();
}

/** The scene's name stands over its first page. */
export const sceneName = (page: Page) => page.locator('.spread > .leaf.l .scenehead');

/** The step of the open spread that lies on this page or on one of the next. */
export async function leafTo(page: Page, step: string): Promise<void> {
  for (let i = 0; i < 14 && !(await seen(page, step).count()); i += 1)
    await press(page, '.turn.next');
  await expect(seen(page, step).first()).toBeVisible();
}

/** The game is brought to the open page, when the master only looks at it. */
export async function playHere(page: Page): Promise<void> {
  if (await seen(page, '[data-act="g-play"]').count()) await press(page, '[data-act="g-play"]');
}

/** A turn of the evening's end by its words, opened: how it goes on lies on the right page. */
export async function openTurn(page: Page, words: string): Promise<void> {
  const row = page.locator('.spread > .leaf.l .st.k-turn').filter({ hasText: words });
  for (let i = 0; i < 6 && (await page.locator('.turn.back:enabled').count()); i += 1) {
    if (await page.locator('.spread > .leaf.l .scenehead').count()) break;
    await press(page, '.turn.back');
  }
  for (let i = 0; i < 6 && !(await row.count()); i += 1) await press(page, '.turn.next');
  await row.locator('.open').click();
  await expect(row).toHaveClass(/\bon\b/);
}

/** The table on the TV of the same device, in a window of its own. */
export async function tableOf(page: Page, group = 'lighthouse'): Promise<Page> {
  const tv = await page.context().newPage();
  await tv.goto(`/#tv-${group}`);
  await expect(tv.locator('.tv[data-view]')).toBeVisible();
  return tv;
}

/** Puts what a table has kept into the store before the page opens, once for a window. */
export async function keptTable(page: Page, kept: Readonly<Record<string, unknown>>) {
  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('seeded')) return;
    for (const [key, value] of Object.entries(seed))
      localStorage.setItem(`ltw-table:${key}`, JSON.stringify(value));
    sessionStorage.setItem('seeded', '1');
  }, kept);
}
