import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1420 (ADR 0086): the path through the evenings on the contents page — where the
 * ribbon lies, the evenings marked played, the next by the book, the clues the table found and the
 * days the log saw an evening. Marks are the DM's and stay through a reload.
 */
test('the contents page shows the path and follows the DM’s marks', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Оглавление' }).click();
  const rows = page.locator('.path-row');
  await expect(page.locator('.path-sum')).toContainText('Сыграно 0 из 12 вечеров');
  await expect(rows.first()).toHaveClass(/is-next/);
  await expect(rows.first().locator('.path-hint')).toHaveText('Дальше по книге');

  // The first evening: open it, find a clue, lay the ribbon at its end and mark it played.
  await rows.first().locator('.path-go').click();
  // The evening is begun, so that the log sees it (offline Stage 1530).
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  for (let i = 0; i < 12 && !(await page.locator('.close-evening').isVisible()); i += 1)
    await page.keyboard.press('ArrowRight');
  // The single steps of «Закончить вечер» stay under «По отдельности» (playtest finding 14).
  await page.locator('.close-evening .close-apart summary').click();
  await page.getByRole('button', { name: 'Заложить ленту' }).click();
  await page.locator('.close-evening .close-apart summary').click();
  await page.locator('.played-mark').click();
  await expect(page.locator('.played-mark')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.bookmark[data-part="clues"]').click();
  // How a clue is found is said in Russian, not as the data's method word.
  await expect(page.locator('#clue-harbor-log')).toContainText('Как найти. Осмотреть место.');
  await expect(page.locator('#clue-harbor-log')).not.toContainText('inspect');
  const found = page.locator('#clue-harbor-log .found-toggle');
  await found.click();
  await expect(found).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Оглавление' }).click();
  await expect(page.locator('.path-sum')).toContainText('Сыграно 1 из 12 вечеров');
  await expect(page.locator('.path-sum')).toContainText('дальше по книге: Вечер второй');
  await expect(rows.first()).toHaveClass(/is-here/);
  await expect(rows.first().locator('.path-hint')).toContainText(
    'Лента здесь · сыгран · улики: найдено 1 из 2 · в журнале:',
  );
  await expect(rows.nth(1).locator('.path-hint')).toHaveText('Дальше по книге');

  // «Сыгран» beside an evening on the contents page, kept through a reload.
  await rows.nth(1).locator('.played-toggle').click();
  await page.reload();
  await page.getByRole('button', { name: 'Оглавление' }).click();
  await expect(rows.nth(1).locator('.played-toggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.nth(2).locator('.path-hint')).toHaveText('Дальше по книге');
  await expect(page.locator('.path-sum')).toContainText('Сыграно 2 из 12 вечеров');
});
