import { expect, test } from '@playwright/test';

import { sceneName } from './evening-steps.ts';
import { openBook, press, seen, still, tab } from './the-book.ts';

/**
 * The search and the master's own notes (ADR 0081): «/» or the contents open the search, a result
 * opens its page, Enter takes the first, Escape gives the focus back; a note stays with its page
 * through a reload, the search finds it, and an emptied one is gone.
 */
test('the search finds a person, a scene and a find and opens each', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'contents');
  const opener = page.locator('.leaf.l [data-act="search"]');
  await opener.click();
  const slip = page.getByRole('dialog', { name: 'Поиск по книге' });
  const field = slip.getByRole('searchbox', { name: 'Что найти' });
  await expect(field).toBeFocused();
  await expect(slip.locator('.book-find-count')).toHaveText('Наберите хотя бы две буквы.');

  await field.fill('шпуль');
  await expect(slip.locator('.find-hit').first()).toContainText('Шпуль');
  await slip.locator('.find-hit').first().click();
  await expect(slip).toHaveCount(0);
  await still(page);
  await expect(seen(page, '.tabs .on')).toHaveAttribute('data-tab', 'people');
  await expect(page.locator('.leaf.r h2')).toHaveText('Шпуль');

  // «/» opens it again, with the last query; Enter opens the first result.
  await page.keyboard.press('/');
  await expect(field).toHaveValue('шпуль');
  await field.fill('заблудившийся ветер');
  await page.keyboard.press('Enter');
  await still(page);
  await expect(page.locator('.leaf.l .run')).toContainText('Вечер второй');
  await expect(sceneName(page)).toHaveText('Заблудившийся ветер');

  await page.keyboard.press('/');
  await field.fill('журнал пристани');
  await slip.locator('.find-hit', { hasText: 'Улика' }).first().click();
  await still(page);
  await expect(seen(page, '.tabs .on')).toHaveAttribute('data-tab', 'journal');
  await expect(page.locator('.leaf.r h2')).toHaveText('Журнал пристани');

  // Escape closes and gives the focus back.
  await tab(page, 'contents');
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(slip).toHaveCount(0);
  await expect(opener).toBeFocused();
  expect(errors).toEqual([]);
});

test('a note stays on its page and the search finds it', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'story');
  const note = page.locator('[data-note]');
  await note.fill('Стол решил плыть к маяку ночью.\nРуна обещала фонарь.');
  await note.blur();

  // Another page has none; back again it is there, also after a reload.
  await press(page, '.turn.next');
  while (!(await sceneName(page).count())) await press(page, '.turn.next');
  await expect(sceneName(page)).toHaveText('Ваш стол на празднике');
  await expect(note).toHaveValue('');
  await page.reload();
  await expect(page.locator('.story')).toBeVisible();
  await press(page, '.turn.back');
  await expect(note).toHaveValue('Стол решил плыть к маяку ночью.\nРуна обещала фонарь.');

  await page.keyboard.press('/');
  const field = page.getByRole('searchbox', { name: 'Что найти' });
  await field.fill('плыть к маяку');
  await expect(page.locator('.find-hit').first()).toContainText('Ваша заметка');
  await page.keyboard.press('Escape');

  // Emptied, it is gone from the page and from the search.
  await note.fill('');
  await note.blur();
  await page.reload();
  await expect(note).toHaveValue('');
  await page.keyboard.press('/');
  await field.fill('плыть к маяку');
  await expect(page.locator('.find-results')).not.toContainText('Ваша заметка');
  expect(errors).toEqual([]);
});
