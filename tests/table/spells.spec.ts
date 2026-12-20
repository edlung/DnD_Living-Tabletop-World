import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1470 (ADR 0090): a spellcaster's card has spells to cast — cantrips and the circles
 * it has slots for, each with what the card rolls: the spell attack, the damage, the healing, or the
 * saving throw the target makes. A fighter's card has none.
 */
test('a wizard’s card: cantrips, circles with slots, an attack and its damage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-mika');
  const book = page.locator('.spell-book');
  await expect(book.locator('h2 small')).toHaveText(/атака \+\d+ · Сл \d+/);
  await expect(book.locator('.circle').first().locator('.slot-row span')).toHaveText('Заговоры');
  await expect(book.locator('.circle').first().locator('.slot')).toHaveCount(0);
  const bolt = book.locator('[data-spell="fire-bolt"]');
  await expect(bolt).toContainText('действие · 120 фт');
  await expect(bolt.getByRole('button', { name: /^Урон 1к10$/ })).toBeVisible();
  // The book's own spells stay, in their circles; no fireball before the 3rd circle's slots.
  await expect(book.locator('[data-spell="misty-step"]')).toContainText('бонусное действие');
  await expect(book.locator('[data-spell="fireball"]')).toHaveCount(0);
  await expect(book.locator('[data-spell="burning-hands"] .spell-save')).toHaveText(
    /Спасбросок: Ловкость · Сл \d+/,
  );

  await bolt.getByRole('button', { name: /^Атака \+\d+$/ }).click();
  await expect(page.locator('.throw-receipt')).toContainText('к20');
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(page.locator('.throw')).toHaveCount(0, { timeout: 15_000 });

  // A slot of the first circle is marked by hand, and stays after a reload.
  const first = book.locator('.slot[data-level="0"]').first();
  await first.click();
  await expect(first).toHaveClass(/is-spent/);
  await page.reload();
  await expect(page.locator('.spell-book .slot[data-level="0"]').first()).toHaveClass(/is-spent/);
});

test('the 5th level opens the third circle; a fighter has no spell book', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-mika');
  for (let i = 0; i < 2; i += 1) await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.locator('.player-level b')).toHaveText('5');
  const book = page.locator('.spell-book');
  await expect(book.locator('[data-spell="fireball"]')).toContainText('Урон 8к6');
  await expect(book.locator('[data-spell="fire-bolt"]')).toContainText('Урон 2к10');
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.player .hero-name-plate')).toBeVisible();
  await expect(page.locator('.spell-book')).toHaveCount(0);
});

/**
 * Offline Stage 1639: a Long Rest gives the spent slots back on the page at once — the marks had
 * stayed until the card was opened again.
 */
test('a Long Rest clears the spent slots on the card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-mika');
  const first = page.locator('.spell-book .slot[data-level="0"]').first();
  await first.click();
  await expect(first).toHaveClass(/is-spent/);
  await page.getByRole('button', { name: 'Долгий отдых' }).click();
  await page.getByRole('button', { name: 'Отдохнуть' }).click();
  await expect(page.locator('.player-sheet')).toHaveCount(0);
  await expect(page.locator('.spell-book .slot.is-spent')).toHaveCount(0);
});
