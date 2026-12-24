import { expect, test } from '@playwright/test';

import { toPage } from './evening-steps.ts';
import { begin, openBook, press, seen, tab } from './the-book.ts';

/**
 * The path through the evenings (ADR 0086): where the table is, the evenings marked played, the next
 * one by the book and the finds the table has. The marks are the master's and stay through a reload.
 */
test('the contents show the path and follow the master’s marks', async ({ page }) => {
  const errors = await openBook(page);
  const rows = page.locator('.toc > li');
  await tab(page, 'contents');
  await expect(rows).toHaveCount(12);
  await expect(page.locator('.toc li.told')).toHaveCount(0);
  await expect(page.locator('.toc li.here')).toHaveCount(0);

  // The first evening: begin it, go to its end, lay the ribbon there and mark it played by hand.
  await tab(page, 'gather');
  await begin(page);
  await toPage(page, 1, 'ending');
  await expect(page.locator('.leaf.l .ribbon')).toHaveCount(0);
  // The single steps of «Закончить вечер» stay under «По отдельности» (playtest finding 14).
  await page.locator('.close-evening .close-apart summary').click();
  await press(page, '.close-evening [data-act="ribbon"]');
  await expect(page.locator('.leaf.l .ribbon')).toBeVisible();
  await press(page, '.close-evening .played-mark');
  await expect(page.locator('.played-mark')).toHaveAttribute('aria-pressed', 'true');

  // How a find is made is said in Russian, not as the data's method word.
  await tab(page, 'journal');
  await press(page, '[data-act="g-tab"][data-tab="finds"]');
  await press(page, '[data-act="g-find"][data-key="harbor-log"]');
  await expect(page.locator('.leaf.r')).toContainText('Как найти. Осмотреть место.');
  await expect(page.locator('.leaf.r')).not.toContainText('inspect');
  const found = page.locator('.finds .tick[data-key="harbor-log"]');
  await found.click();
  await expect(found).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.leaf.l .tool')).toContainText('Найдено 1 из 22');

  await tab(page, 'contents');
  await expect(rows.first()).toHaveClass(/\btold\b/);
  await expect(rows.first()).toHaveClass(/\bhere\b/);
  await expect(rows.first()).toContainText('сыгран');
  await expect(rows.nth(1)).not.toContainText('сыгран');

  // Another evening played without this book is marked at its own end, and it stays.
  await toPage(page, 2, 'ending');
  await page.locator('.close-evening .close-apart summary').click();
  await press(page, '.close-evening .played-mark');
  await page.reload();
  await tab(page, 'contents');
  await expect(page.locator('.toc li.told')).toHaveCount(2);
  await expect(rows.nth(1)).toHaveClass(/\btold\b/);
  await tab(page, 'journal');
  await expect(seen(page, '[data-act="g-tab"][data-tab="finds"]').first()).toContainText('1 из 22');
  expect(errors).toEqual([]);
});

test('the contents say what is next, what was found and when it was played', async ({ page }) => {
  await openBook(page);
  const rows = page.locator('.toc > li');
  await tab(page, 'contents');
  await expect(page.locator('.leaf.l')).toContainText('Сыграно 0 из 12 вечеров');
  await expect(rows.first()).toContainText('дальше по книге');
  await tab(page, 'gather');
  await begin(page);
  await toPage(page, 1, 'ending');
  await page.locator('.close-evening .close-apart summary').click();
  await press(page, '.close-evening .played-mark');
  await tab(page, 'journal');
  await press(page, '[data-act="g-tab"][data-tab="finds"]');
  await page.locator('.finds .tick[data-key="harbor-log"]').click();
  await tab(page, 'contents');
  await expect(page.locator('.leaf.l')).toContainText('Сыграно 1 из 12 вечеров');
  await expect(rows.first()).toContainText('найдено 1 из 2');
  await expect(rows.first()).toContainText(String(new Date().getDate()));
  await expect(rows.nth(1)).toContainText('дальше по книге');
});
