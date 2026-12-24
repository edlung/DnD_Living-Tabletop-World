import { expect, test } from '@playwright/test';

import { toPage } from './evening-steps.ts';
import { begin, openBook, press, tab } from './the-book.ts';

/**
 * What a careful master looks for before anybody comes (2026-12-24): the whole truth, what tonight
 * needs, a rehearsal that leaves no trace, an evening that begins at its beginning however far the
 * book was read, the prices, a note on a person.
 */
test('the truth and tonight’s needs lie on one press from the gathering', async ({ page }) => {
  const errors = await openBook(page);
  await page.locator('.tonight summary').click();
  await expect(page.locator('.tonight li').first()).toContainText('сцены');
  await press(page, '[data-act="g-tab"][data-tab="truth"]');
  await expect(page.locator('.secrets li').first().locator('.hush')).not.toBeEmpty();
  await expect(page.locator('.plan-of li')).toHaveCount(12);
  await tab(page, 'rules');
  await expect(page.locator('.law').first()).toContainText('Захват');
  await page.getByText('Сколько стоит').click();
  await expect(page.locator('.goods')).toContainText('Верёвка');
  await tab(page, 'people');
  const note = page.locator('[data-person]');
  await note.fill('У нас его зовут дядя Боря.');
  await note.blur();
  await page.reload();
  await expect(page.locator('[data-person]')).toHaveValue('У нас его зовут дядя Боря.');
  expect(errors).toEqual([]);
});

test('reading ahead and rehearsing leave the first evening at its beginning', async ({ page }) => {
  const errors = await openBook(page);
  await toPage(page, 8, 1);
  await tab(page, 'gather');
  await expect(page.locator('.leaf.r .tool')).toContainText('Вечер первый');

  await press(page, '[data-act="g-practice"]');
  await tab(page, 'story');
  await expect(page.locator('.leaf.r .run')).toContainText('Репетиция');
  await press(page, '.onward');
  await press(page, '.onward');
  await press(page, '.run [data-act="g-practice"]');
  const kept = await page.evaluate(() => ({
    played: localStorage.getItem('ltw-table:steps-played:lighthouse'),
    journal: localStorage.getItem('ltw-table:journal:lighthouse'),
  }));
  expect(kept.played ?? '{}').toBe('{}');
  expect(kept.journal ?? '[]').toBe('[]');
  await begin(page);
  await expect(page.locator('.leaf.l .run')).toContainText('Вечер первый');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');
  expect(errors).toEqual([]);
});
