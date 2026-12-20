import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1430 (ADR 0087): printing to paper — from the book's title page to the print page:
 * a sheet a hero with the subclass and the QR code, the DM's memo, the handouts by choice; the
 * choice stays; «Печать» calls the browser's print; on paper only the sheets, one hero a page.
 */
test('the print page lays out the heroes’ sheets, the memo and the handouts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#dm-lighthouse');
  await page.getByRole('link', { name: 'Напечатать листы героев и памятку' }).click();
  await expect(page).toHaveURL(/#print-lighthouse$/);
  const sheets = page.locator('.hero-sheet');
  await expect(sheets).toHaveCount(4);
  await expect(sheets.first()).toContainText('Воин, 3 уровень · Чемпион');
  await expect(sheets.first().locator('svg.qr')).toBeVisible();
  await expect(page.locator('.dm-memo h2')).toHaveText('Памятка мастера');
  await expect(page.locator('.print-count')).toHaveText(
    'К печати: 4 листа героев, памятка мастера.',
  );

  // One hero out, the handouts in; the choice is kept.
  await page.getByRole('checkbox', { name: 'Тэс Быстрый Стежок' }).uncheck();
  await page.getByRole('checkbox', { name: /Раздатки/ }).check();
  await expect(sheets).toHaveCount(3);
  await expect(page.locator('.handout-page')).toHaveCount(17);
  await page.reload();
  await expect(sheets).toHaveCount(3);
  await expect(page.locator('.print-count')).toContainText('17 раздаток');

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

test('on paper the bar is gone and a hero’s sheet fits one A4 page', async ({ page }) => {
  // A4 less 10 mm margins at 96 dpi: 718 × 1047 px.
  await page.setViewportSize({ width: 718, height: 1047 });
  await page.goto('/#print-lighthouse');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-bar')).toBeHidden();
  await expect(page.locator('.hero-sheet')).toHaveCount(4);
  const heights = await page
    .locator('.hero-sheet')
    .evaluateAll((sheets) => sheets.map((s) => s.getBoundingClientRect().height));
  expect(heights.length).toBe(4);
  for (const height of heights) expect(height).toBeLessThanOrEqual(1047);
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
  for (const height of heights) expect(height).toBeLessThanOrEqual(1047);
});
