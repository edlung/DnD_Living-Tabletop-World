import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stage 1760: a fight is counted again for the table's own heroes when the DM gives one of
 * them another class; the fight's page says so, and the foes' numbers follow.
 */
const keeperHits = async (page: Page): Promise<number> => {
  const keeper = page.locator('.dm .statblock', { hasText: 'Смотритель причала' }).first();
  return Number(
    /Хиты\s*(\d+)/.exec((await keeper.locator('.statline').innerText()).replace(/\s+/g, ' '))?.[1],
  );
};

test('a class changed at the table counts the fights again', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  const gauge = page.locator('.dm .fight-gauge');
  await expect(gauge).not.toContainText('Пересчитан');
  const before = await keeperHits(page);

  // Финн, the book's Fighter, made a Wizard: the party strikes less hard.
  await page.locator('.bookmark[data-part="heroes"]').click();
  await page
    .locator('.hero-page', { hasText: 'Финн' })
    .first()
    .getByRole('button', { name: 'Класс героя: изменить' })
    .click();
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Волшебник/ })
    .click();
  await page.locator('.bookmark[data-part="fights"]').click();
  await expect(gauge).toContainText('Пересчитан под классы героев за этим столом.');
  await expect(gauge).toContainText(/Расчёт для 4 героев 3-го уровня/);
  expect(await keeperHits(page)).not.toBe(before);
});
