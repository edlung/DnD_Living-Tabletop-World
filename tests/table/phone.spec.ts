import { devices, expect, test, type Page } from '@playwright/test';

import { openBook, press, seen, tab, tool } from './the-book.ts';
import { leaf, notesRead } from './phone-sheet.ts';

/**
 * Every screen on every size: a small phone, a phone and a phone held wide open each screen without
 * a sideways scroll; on a phone the master's book is one page at a time and its dice are at hand.
 */
const SIZES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 832, height: 400 },
] as const;
const SCREENS = [
  ['/', '.case .stand, .case .lying'],
  ['/#start-lighthouse', '.title-leaf h1'],
  ['/#start-drawer', '.drawer-sheet'],
  ['/#check', '.door, .device'],
  ['/#player-lighthouse', '.player.choose li'],
  ['/#tv-lighthouse', '.tv-words h1'],
] as const;
const TABS = [
  'gather',
  'story',
  'contents',
  'world',
  'people',
  'heroes',
  'journal',
  'table',
  'rules',
];
const PAGES = ['deeds', 'skills', 'bag', 'diary'] as const;

/** How far the screen, or a box that scrolls within it, goes sideways. */
const sideways = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll<HTMLElement>('.scroll')]
      .filter((box) => box.clientWidth > 0)
      .map((box) => box.scrollWidth - box.clientWidth);
    const root = document.documentElement;
    return Math.max(root.scrollWidth - window.innerWidth, ...boxes);
  });
/** The right page of an open bookmark, where one page fits; false where both lie open. */
async function overLeaf(page: Page): Promise<boolean> {
  const over = seen(page, '.leaf.l [data-act="g-side"]');
  if (!(await over.count())) return false;
  await over.first().click();
  await expect(page.locator('.leaf.r')).toBeInViewport();
  return true;
}

for (const size of SIZES) {
  test(`no screen scrolls sideways at ${String(size.width)}×${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await notesRead(page);
    for (const [screen, ready] of SCREENS) {
      await page.goto(screen);
      await expect(page.locator(ready).first()).toBeVisible();
      expect(await sideways(page), screen).toBeLessThanOrEqual(0);
    }
    await page.goto('/#player-lighthouse-finn');
    for (const name of PAGES) {
      await leaf(page, name);
      expect(await sideways(page), name).toBeLessThanOrEqual(0);
    }
    await openBook(page);
    for (const name of TABS) {
      await tab(page, name);
      expect(await sideways(page), name).toBeLessThanOrEqual(0);
      // The right pages of the smallest phone have a test of their own.
      if (size.width < 350 || !(await overLeaf(page))) continue;
      expect(await sideways(page), `${name}, the right page`).toBeLessThanOrEqual(0);
      await press(page, '.leaf.r [data-act="g-side"]');
    }
  });
}

test('the right pages of the book fit the smallest phone', async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  await openBook(page);
  const wide: string[] = [];
  for (const name of TABS) {
    await tab(page, name);
    expect(await overLeaf(page)).toBe(true);
    if ((await sideways(page)) > 1) wide.push(name);
    await press(page, '.leaf.r [data-act="g-side"]');
  }
  expect(wide).toEqual([]);
});

test('a phone held wide shows the hero’s first attack whole', async ({ page }) => {
  await page.setViewportSize(SIZES[2]);
  await notesRead(page);
  await page.goto('/#player-lighthouse-finn');
  const attack = page.locator('.weapon').first();
  await attack.scrollIntoViewIfNeeded();
  await expect(attack).toBeInViewport({ ratio: 1 });
});

test.describe('in Safari on an iPhone', () => {
  test.use({ userAgent: devices['iPhone 14'].userAgent });

  test('the note about the seven days leaves the bookmarks to be pressed', async ({ page }) => {
    await page.setViewportSize(SIZES[2]);
    await page.goto('/#player-lighthouse-finn');
    await expect(page.locator('.keep-note')).toContainText('Safari стирает данные');
    const dice = await page.locator('.player-dice').boundingBox();
    for (const at of ['.p-tabs', '.keep-note [data-keep-close]']) {
      const box = await page.locator(at).boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0), at).toBeLessThanOrEqual(dice?.y ?? 0);
    }
  });
});

test('the master’s dice are put away on a phone and come back with what was taken', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await openBook(page);
  await press(page, '[data-act="g-tab"][data-tab="story"]');
  const tray = page.locator('.tray');
  await expect(tray).toBeHidden();
  await tool(page, 'dice');
  await expect(tray).toBeVisible();
  await tray.locator('[data-die="6"]').click();
  await tray.locator('[data-die="6"]').click();
  // Both ways to throw are within the screen.
  for (const where of ['self', 'table'])
    await expect(tray.locator(`[data-where="${where}"]`)).toBeInViewport({ ratio: 1 });
  await page.locator('.bk-dice-off').click();
  await expect(tray).toBeHidden();
  await tool(page, 'dice');
  await expect(tray.locator('.tray-formula')).toHaveText('2к6');
  expect(errors).toEqual([]);
});
