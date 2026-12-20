import { expect, test, type Page } from '@playwright/test';

async function toggle(page: Page, name: string) {
  await page.locator('.cond-open').click();
  const sheet = page.getByRole('dialog', { name: 'Состояния' });
  await sheet.getByRole('button', { name, exact: true }).click();
  await sheet.getByRole('button', { name: 'Готово' }).click();
}

async function closeRoll(page: Page) {
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(page.locator('.throw')).toHaveCount(0);
}

test('an ability check, a trained skill and expertise each add the correct bonus once', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  for (const [label, bonus] of [
    ['Проверка: Ловкость', 3],
    ['Акробатика', 5],
    ['Скрытность', 7],
  ] as const) {
    await page.locator(`[data-p="roll"][data-label="${label}"]`).click();
    const receipt = page.locator('.throw.is-done .throw-receipt');
    await expect(receipt.locator('.fine')).toHaveText(`к20 + ${bonus}`);
    await expect(receipt.locator('.arithmetic')).toHaveText(
      new RegExp(`^\\d+ \\+ ${bonus} = \\d+`),
    );
    const die = Number((await receipt.locator('.arithmetic').innerText()).split(' ')[0]);
    expect(die).toBeGreaterThanOrEqual(1);
    expect(die).toBeLessThanOrEqual(20);
    await expect(receipt.locator('[data-roll-result]')).toHaveText(String(die + bonus));
    await closeRoll(page);
  }
});

test('a paralyzed hero fails Strength and Dexterity saves automatically and can still roll Wisdom', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  await toggle(page, 'Парализован');
  for (const ability of ['Сила', 'Ловкость']) {
    await page.locator(`[data-label="Спасбросок: ${ability}"]`).click();
    await expect(page.locator('.checks [role="status"]')).toContainText(
      `Спасбросок: ${ability} — автоматический провал`,
    );
    await expect(page.locator('.throw')).toHaveCount(0);
  }
  await page.locator('[data-label="Спасбросок: Мудрость"]').click();
  await expect(page.locator('.throw-receipt .fine')).toBeVisible();
  await closeRoll(page);
  await toggle(page, 'Парализован');
  await page.locator('[data-label="Спасбросок: Ловкость"]').click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText('к20 + 5');
});

test('restraint gives Dexterity saves disadvantage and cancels a chosen advantage', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  await toggle(page, 'Опутан');
  const dex = page.locator('[data-label="Спасбросок: Ловкость"]');
  await dex.click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText('к20 + 5 с помехой');
  await closeRoll(page);
  await page.locator('[data-mode="advantage"]').click();
  await dex.click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText('к20 + 5');
});
