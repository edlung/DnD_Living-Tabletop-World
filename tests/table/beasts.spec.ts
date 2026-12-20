import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1770: a Druid's card lists the beasts its level may become, with the SRD's numbers
 * and their attacks to roll; the 4th level opens the half-rated ones.
 */
test('a Druid sees its beast forms by level and rolls a wolf’s bite', async ({ page }) => {
  await page.goto('/#start');
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:heroclass:lighthouse:asya', JSON.stringify('druid-keeper'));
  });
  await page.goto('/#player-lighthouse-asya');
  const forms = page.locator('.beast-forms');
  await expect(forms.locator('h3')).toHaveText('Облики зверей');
  await expect(forms).toContainText('известно 4 облика');
  const wolf = forms.locator('[data-beast="wolf"]');
  await expect(wolf.locator('.beast-line')).toHaveText('КД 12 · 40 фт');
  await expect(forms.locator('[data-beast="black-bear"]')).toHaveCount(0);
  await wolf.getByRole('button', { name: 'Атака +4' }).click();
  await expect(page.locator('.throw-receipt')).toContainText('к20');
  await page.getByRole('button', { name: 'Закрыть результат' }).click();

  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.locator('.player-level b')).toHaveText('4');
  await expect(forms.locator('[data-beast="black-bear"]')).toBeVisible();
  await expect(forms).toContainText('известно 6 обликов');
});
