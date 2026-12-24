import { expect, test, type Page } from '@playwright/test';

import { closeThrow, leaf } from './phone-sheet.ts';

/**
 * What the sheet adds to a d20 by itself: an ability, a trained skill and expertise each once; a
 * condition that fails a saving throw without dice, gives it disadvantage or takes a chosen advantage
 * off.
 */
async function toggle(page: Page, name: string): Promise<void> {
  await leaf(page, 'deeds');
  await page.locator('.cond-open').click();
  const sheet = page.getByRole('dialog', { name: 'Состояния' });
  await sheet.getByRole('button', { name, exact: true }).click();
  await sheet.getByRole('button', { name: 'Готово' }).click();
  await expect(sheet).toHaveCount(0);
}
const save = (page: Page, ability: string) =>
  page.locator(`[data-p="roll"][data-label="Спасбросок: ${ability}"]`);

test('an ability check, a trained skill and expertise each add the correct bonus once', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  for (const [on, label, bonus] of [
    ['deeds', 'Проверка: Ловкость', 3],
    ['skills', 'Акробатика', 5],
    ['skills', 'Скрытность', 7],
  ] as const) {
    await leaf(page, on);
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
    await closeThrow(page);
  }
});

test('a paralyzed hero fails Strength and Dexterity saves automatically and can still roll Wisdom', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  await toggle(page, 'Парализован');
  await leaf(page, 'skills');
  const said = page.locator('.save-result[role="status"]');
  for (const ability of ['Сила', 'Ловкость']) {
    await save(page, ability).click();
    await expect(said).toBeVisible();
    await expect(said).toContainText(`Спасбросок: ${ability} — автоматический провал`);
    await expect(page.locator('.throw')).toHaveCount(0);
  }
  await save(page, 'Мудрость').click();
  await expect(page.locator('.throw-receipt .fine')).toBeVisible();
  await closeThrow(page);
  await toggle(page, 'Парализован');
  await leaf(page, 'skills');
  await save(page, 'Ловкость').click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText('к20 + 5');
});

test('restraint gives Dexterity saves disadvantage and cancels a chosen advantage', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-tess');
  await toggle(page, 'Опутан');
  await leaf(page, 'skills');
  const dex = save(page, 'Ловкость');
  await dex.click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText('к20 + 5 с помехой');
  await closeThrow(page);
  const advantage = page.locator('.player-dice [data-mode="advantage"]');
  await advantage.click();
  await expect(advantage).toHaveAttribute('aria-pressed', 'true');
  await dex.click();
  await expect(page.locator('.throw-receipt .fine')).toHaveText('к20 + 5');
});
