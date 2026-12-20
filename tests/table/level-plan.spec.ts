import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1650 (ADR 0103): every book says when its heroes rise a level. An evening's
 * ending before a rise says so with the press that raises the table; a book that had no plan of
 * its own gets one from the builder — twice in eight evenings.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('an evening’s ending says the heroes rise, and one press raises the table', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('ltw-table:pagekey:lighthouse', JSON.stringify('ending:6'));
    sessionStorage.setItem('seeded', '1');
  });
  await page.goto('/#dm-lighthouse');
  const rise = page.locator('.dm .level-up');
  await expect(rise).toContainText('герои поднимаются на 4-й уровень');
  await rise.getByRole('button', { name: 'Поднять уровень стола до 4' }).click();
  await expect(rise).toContainText('Стол уже на 4-м уровне');
  await expect(rise.getByRole('button')).toHaveCount(0);

  // An evening that is not before a rise says nothing of levels.
  await page.locator('.dm [data-act="prev"]').click();
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер четвёртый' }).click();
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  await expect(page.locator('.dm .close-evening')).toBeVisible();
  await expect(page.locator('.dm .level-up')).toHaveCount(0);
});

test('a book of eight evenings rises after the third and the sixth', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(crown);
  await expect(page.locator('.shelf-book[data-book="marrow-crown"]')).toBeVisible();
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:pagekey:marrow-crown', JSON.stringify('ending:3'));
  });
  await page.goto('/#dm-marrow-crown');
  await expect(page.locator('.dm .level-up')).toContainText('герои поднимаются на 4-й уровень');

  const evening = async (name: string) => {
    await page.locator('.bookmarks [data-act="contents"]').click();
    await page.locator('.dm .page.left button', { hasText: name }).click();
    await expect(page.locator('.dm .chapter-title')).toBeVisible();
  };
  await evening('Вечер первый');
  await expect(page.locator('.dm .evening-facts')).toContainText('Уровень героев по книге: 3');
  await evening('Вечер четвёртый');
  await expect(page.locator('.dm .evening-facts')).toContainText('Уровень героев по книге: 4');
  await expect(page.locator('.dm .level-hint')).toContainText('стол сейчас на 3-м');
  await evening('Вечер восьмой');
  await expect(page.locator('.dm .evening-facts')).toContainText('Уровень героев по книге: 5');
});
