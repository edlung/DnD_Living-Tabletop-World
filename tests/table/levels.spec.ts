import { expect, test, type Page } from '@playwright/test';

import { openHero, sheetPage } from './hero-phone.ts';
import { importedBook, importedId } from './imported-book.ts';
import { heroCode, openBook, phoneAt, press, tab } from './the-book.ts';

/**
 * The table levels up. The master raises the heroes beside their list, the sheets and the codes
 * follow with the numbers of the SRD tables, and a phone with no book to hear sets its level itself
 * (ADR 0091). Every book says when its heroes rise (ADR 0103): at the end of the evening before,
 * and at the opening of an evening written higher than the table stands.
 */
const levelRow = (page: Page) => page.getByRole('group', { name: 'Уровень героев' });
/** An evening's opening, or its end, from the contents. */
const evening = async (page: Page, n: number, at: 'opening' | 'end'): Promise<void> => {
  await tab(page, 'contents');
  await press(page, `.toc [data-act="g-evening"][data-n="${String(n)}"]`);
  await press(page, `.tocs li:${at === 'end' ? 'last' : 'first'}-child button`);
};

test('the master levels the table up and the hero’s sheet follows', async ({ page, browser }) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  const row = levelRow(page);
  await expect(row.locator('strong')).toHaveText('3');
  await expect(row.getByRole('button', { name: 'Уровень ниже' })).toBeDisabled();
  await row.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(row.locator('strong')).toHaveText('4');
  await row.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(row.locator('strong')).toHaveText('5');
  await expect(page.locator('.leaf.r .hero-page h2 + p')).toContainText('5 уровень');
  const code = await heroCode(page);
  expect(code).toMatch(/^#hero-[A-Za-z0-9_-]+\.5(~[A-Za-z0-9_-]{22})?$/);

  // Without the table's room: a phone with no link to the master's book has the code alone.
  const phone = await phoneAt(browser, code.replace(/~.*$/, ''));
  await sheetPage(phone, 'diary');
  const level = phone.locator('.player-level b');
  await expect(level).toHaveText('5');
  // Finn: a fighter (d10) with Constitution 16 gains 9 hit points a level: 31 → 49.
  await expect(phone.locator('.hp-note')).toHaveText('из 49');
  await expect(phone.getByRole('button', { name: 'Уровень ниже' })).toBeDisabled();
  await phone.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(level).toHaveText('6');
  await expect(phone.locator('.hp-note')).toHaveText('из 58');
  await expect(phone.locator('.hp-now')).toHaveText('58');
  await phone.context().close();
  expect(errors).toEqual([]);
});

test('an old code of the fifth level follows the master’s correction, and after a reload', async ({
  page,
  browser,
}) => {
  await openBook(page);
  await openHero(page, 'finn');
  const row = levelRow(page);
  const up = row.getByRole('button', { name: 'Уровень выше' });
  const down = row.getByRole('button', { name: 'Уровень ниже' });
  await up.click();
  await expect(row.locator('strong')).toHaveText('4');
  await up.click();
  await expect(row.locator('strong')).toHaveText('5');
  const code = await heroCode(page);
  expect(code).toMatch(/\.5~[A-Za-z0-9_-]{22}$/);
  await down.click();
  await down.click();
  await expect(row.locator('strong')).toHaveText('3');
  await expect(down).toBeDisabled();

  const phone = await phoneAt(browser, code);
  await sheetPage(phone, 'diary');
  const level = phone.getByRole('group', { name: 'Уровень героя' });
  await expect(level.getByRole('heading')).toHaveText('Уровень 3', { timeout: 15_000 });
  await phone.reload();
  await sheetPage(phone, 'diary');
  await expect(level.getByRole('heading')).toHaveText('Уровень 3');
  await expect(level).toContainText('ведёт мастер');
  await phone.context().close();
});

test('an evening’s end says the heroes rise, and one press raises the table', async ({ page }) => {
  const errors = await openBook(page);
  await evening(page, 6, 'end');
  const rise = page.locator('.leaf.r .level-up');
  await expect(rise).toContainText('герои поднимаются на 4-й уровень');
  await rise.getByRole('button', { name: 'Поднять уровень стола до 4' }).click();
  await expect(rise).toContainText('Стол уже на 4-м уровне');
  await expect(rise.getByRole('button')).toHaveCount(0);
  await tab(page, 'heroes');
  await expect(levelRow(page).locator('strong')).toHaveText('4');

  // An evening that is not before a rise says nothing of levels.
  await evening(page, 4, 'end');
  await expect(page.locator('.leaf.r .close-page')).toBeVisible();
  await expect(page.locator('.leaf.r .level-up')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a book of eight evenings rises after the third and the sixth', async ({ page }) => {
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles(await importedBook());
  await expect(page.locator('.drawer-parts')).toContainText('стоит на полке');
  await openBook(page, importedId);
  const right = page.locator('.leaf.r');
  await evening(page, 3, 'end');
  await expect(right.locator('.level-up')).toContainText('герои поднимаются на 4-й уровень');
  await evening(page, 6, 'end');
  await expect(right.locator('.level-up')).toContainText('герои поднимаются на 5-й уровень');

  await evening(page, 1, 'opening');
  await expect(right).toContainText('Герои 3 уровня');
  await expect(right.locator('[data-act="level"]')).toHaveCount(0);
  await evening(page, 4, 'opening');
  await expect(right).toContainText('Герои 4 уровня');
  await expect(right).toContainText('Этот вечер написан для 4 уровня, а герои на 3.');
  await evening(page, 8, 'opening');
  await expect(right).toContainText('Герои 5 уровня');
  // One press brings the table to the evening's level, on the same page.
  await press(page, '.leaf.r [data-act="level"]');
  await expect(right).toContainText('Герои 5 уровня');
  await expect(right.locator('[data-act="level"]')).toHaveCount(0);
});
