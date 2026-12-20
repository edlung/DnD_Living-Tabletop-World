import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1320: the shelf says where the table's state stands and, once the table changed
 * since its last save, asks the DM to save it to a file; the save clears the reminder.
 */
test('the shelf reminds the DM to save a changed table, and the save clears it', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.keep-line')).not.toBeEmpty();
  await expect(page.locator('.keep-unsaved')).toBeHidden();

  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="story"]').click();
  await page.goto('/#start');
  const reminder = page.locator('.keep-unsaved');
  await expect(reminder).toBeVisible();

  const saved = page.waitForEvent('download');
  await reminder.getByRole('button', { name: 'Сохранить сейчас' }).click();
  expect((await saved).suggestedFilename()).toMatch(/^стол-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(reminder).toBeHidden();
  await page.reload();
  await expect(page.locator('.keep-unsaved')).toBeHidden();
});
