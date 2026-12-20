import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1370 (ADR 0081): search in the DM's book and the DM's notes in the margins. A
 * result opens its spread or its card; «/» opens the search; a note stays on its spread, through a
 * reload, and the search finds it.
 */
test('the search finds a person, a scene and a clue and opens each', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  const opener = page.getByRole('button', { name: 'Поиск по книге' });
  await opener.click();
  const slip = page.getByRole('dialog', { name: 'Поиск по книге' });
  const field = slip.getByRole('searchbox', { name: 'Что найти' });
  await expect(field).toBeFocused();
  await expect(slip.locator('.book-find-count')).toHaveText('Наберите хотя бы две буквы.');

  await field.fill('шпуль');
  await expect(slip.locator('.find-hit').first()).toContainText('Шпуль');
  await slip.locator('.find-hit').first().click();
  await expect(slip).toHaveCount(0);
  await expect(page.locator('.card-layer')).toBeVisible();
  await expect(page.locator('.card-layer')).toContainText('Шпуль');

  // «/» opens it again, with the last query; Enter opens the first result.
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('/');
  await expect(field).toHaveValue('шпуль');
  await field.fill('заблудившийся ветер');
  await page.keyboard.press('Enter');
  await expect(page.locator('.dm-running').first()).toContainText('Вечер второй');
  await expect(page.locator('.page.left .page-body')).toContainText('Заблудившийся ветер');

  await opener.click();
  await field.fill('журнал пристани');
  await slip.locator('.find-hit', { hasText: 'Улика' }).first().click();
  await expect(page.locator('.bookmark[data-part="clues"]')).toHaveClass(/is-open/);

  // Escape closes and gives the focus back.
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(slip).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('a note in the margin stays on its spread and the search finds it', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="story"]').click();
  const write = page.locator('.page.left .folio-note');
  await write.click();
  const slip = page.getByRole('dialog', { name: 'Заметка на полях' });
  await slip.locator('textarea').fill('Стол решил плыть к маяку ночью.\nРуна обещала фонарь.');
  await slip.getByRole('button', { name: 'Сохранить' }).click();
  const note = page.locator('.page.left .margin-note');
  await expect(note).toContainText('Стол решил плыть к маяку ночью.');
  await expect(note.locator('p')).toHaveCount(2);

  // Another spread has none; back again it is there, also after a reload.
  await page.locator('[data-act="next"]').click();
  await expect(page.locator('.margin-note')).toHaveCount(0);
  await page.reload();
  await page.locator('.bookmark[data-part="story"]').click();
  await expect(page.locator('.page.left .margin-note')).toContainText('плыть к маяку');

  await page.getByRole('button', { name: 'Поиск по книге' }).click();
  await page.getByRole('searchbox', { name: 'Что найти' }).fill('плыть к маяку');
  await expect(page.locator('.find-hit').first()).toContainText('Ваша заметка');
  await page.keyboard.press('Escape');

  // Taken off from the pen on the note.
  await page.getByRole('button', { name: 'Изменить заметку' }).click();
  await page.getByRole('button', { name: 'Убрать заметку' }).click();
  await expect(page.locator('.margin-note')).toHaveCount(0);
});
