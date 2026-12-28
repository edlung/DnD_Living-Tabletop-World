import { expect, test } from '@playwright/test';

import { importedBook, importedId, putOnShelf } from './imported-book.ts';
import { openBook, press, tab } from './the-book.ts';

/** The room of an A4 page less 10 mm margins at 96 dpi: 277 mm are 1046.9 px. */
const ROOM = 1046.9;

/**
 * Printing to paper (ADR 0087): from the pages of the book to the sheets — one a hero with the
 * subclass and the QR code, the master's memo, the handouts by choice; the choice stays; «Печать»
 * calls the browser's print; on paper only the sheets, one hero a page.
 */
test('the print page lays out the heroes’ sheets, the memo and the handouts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBook(page);
  // Two pages of the book lead here: the heroes' and the one read before the first evening.
  await tab(page, 'heroes');
  await expect(page.locator('.leaf.l a[href="#print-lighthouse"]')).toBeVisible();
  await tab(page, 'gather');
  await press(page, '[data-act="g-tab"][data-tab="about"]');
  await page.locator('.leaf.r a[href="#print-lighthouse"]').click();
  await expect(page).toHaveURL(/#print-lighthouse$/);
  const sheets = page.locator('.hero-sheet');
  await expect(sheets).toHaveCount(4);
  await expect(sheets.first()).toContainText('Воин, 3 уровень · Чемпион');
  await expect(sheets.first().locator('svg.qr')).toBeVisible();
  await expect(page.locator('.dm-memo h2')).toHaveText('Памятка мастера');
  // Beside each sheet the hero's path (ADR 0114).
  await expect(page.locator('.path-sheet')).toHaveCount(4);
  await expect(page.locator('.path-sheet').first()).toContainText('Пробный пролёт');
  await expect(page.locator('.print-count')).toHaveText(
    'К печати: 4 листа героев, 4 пути героев, памятка мастера на вечер первый.',
  );
  await page.getByRole('checkbox', { name: 'Пути героев' }).uncheck();
  await expect(page.locator('.path-sheet')).toHaveCount(0);

  // One hero out, the handouts in; the choice is kept.
  await page.getByRole('checkbox', { name: 'Тэс Быстрый Стежок' }).uncheck();
  await page.getByRole('checkbox', { name: /Раздатки/ }).check();
  await expect(sheets).toHaveCount(3);
  // The paper is for the evening that comes, or for the whole book.
  await expect(page.locator('.memo-evening')).toHaveCount(1);
  await expect(page.locator('.handout-page')).toHaveCount(2);
  await page.reload();
  await expect(sheets).toHaveCount(3);
  await expect(page.locator('.print-count')).toContainText('2 раздатки');
  await page.locator('[data-evening]').selectOption('');
  await expect(page.locator('.handout-page')).toHaveCount(17);
  await expect(page.locator('.memo-evening')).toHaveCount(12);

  // «Печать» is the browser's print.
  await page.evaluate(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => {
      (window as unknown as { printed: number }).printed += 1;
    };
  });
  await page.getByRole('button', { name: 'Печать' }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);

  // Nothing chosen: nothing to print.
  await page.getByRole('checkbox', { name: 'Листы героев' }).uncheck();
  await page.getByRole('checkbox', { name: 'Памятка мастера' }).uncheck();
  await page.getByRole('checkbox', { name: /Раздатки/ }).uncheck();
  await expect(page.getByRole('button', { name: 'Печать' })).toBeDisabled();
  await expect(page.locator('.print-count')).toHaveText('Ничего не выбрано.');
});

test('on paper the bar is gone and a hero’s sheet and path fit one A4 page each', async ({
  page,
}) => {
  // A4 less 10 mm margins at 96 dpi: 718 × 1047 px of window, ROOM of page.
  await page.setViewportSize({ width: 718, height: 1047 });
  await page.goto('/#print-lighthouse');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-bar')).toBeHidden();
  await expect(page.locator('.hero-sheet')).toHaveCount(4);
  const heights = await page
    .locator('.hero-sheet, .path-sheet')
    .evaluateAll((sheets) => sheets.map((s) => s.getBoundingClientRect().height));
  expect(heights.length).toBe(8);
  for (const height of heights) expect(height).toBeLessThanOrEqual(ROOM);
});

test('with six at the table the words to five companions still fit one A4 page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 718, height: 1047 });
  await putOnShelf(page, await importedBook());
  await page.evaluate((key) => {
    localStorage.setItem(key, '6');
  }, `ltw-table:party:${importedId}`);
  await page.goto(`/#print-${importedId}`);
  await page.emulateMedia({ media: 'print' });
  const words = page.locator('.path-sheet.is-words');
  await expect(words).toHaveCount(6);
  await expect(words.first().locator('.pp-word')).toHaveCount(5);
  for (const height of await words.evaluateAll((sheets) =>
    sheets.map((s) => s.getBoundingClientRect().height),
  ))
    expect(height).toBeLessThanOrEqual(ROOM);
});

test('at the 20th level a hero’s sheet still fits one A4 page', async ({ page }) => {
  await page.setViewportSize({ width: 718, height: 1047 });
  await page.goto('/#print-lighthouse');
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:level:lighthouse', '20');
  });
  await page.reload();
  await expect(page.locator('.hero-sheet').first()).toContainText('20 уровень');
  await page.emulateMedia({ media: 'print' });
  const heights = await page
    .locator('.hero-sheet')
    .evaluateAll((sheets) => sheets.map((s) => s.getBoundingClientRect().height));
  for (const height of heights) expect(height).toBeLessThanOrEqual(ROOM);
});
