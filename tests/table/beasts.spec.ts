import { expect, test } from '@playwright/test';

import { closeThrow, leaf, levelUp, sheetAs } from './phone-sheet.ts';

/**
 * A Druid's sheet lists the beasts its level may become, with the SRD's numbers and their attacks to
 * roll; the 4th level opens the half-rated ones.
 */
test('a Druid sees its beast forms by level and rolls a wolf’s bite', async ({ page }) => {
  await sheetAs(page, 'asya', 'druid-keeper');
  const forms = page.locator('.beast-forms');
  await expect(forms.locator('h3')).toHaveText('Облики зверей');
  await expect(forms).toContainText('известно 4 облика');
  const wolf = forms.locator('[data-beast="wolf"]');
  await expect(wolf.locator('.beast-line')).toHaveText('КД 12 · 40 фт');
  await expect(forms.locator('[data-beast="black-bear"]')).toHaveCount(0);
  await wolf.getByRole('button', { name: 'Атака +4' }).click();
  await expect(page.locator('.throw-receipt')).toContainText('к20');
  await closeThrow(page);

  await levelUp(page, 4);
  await leaf(page, 'deeds');
  await expect(forms.locator('[data-beast="black-bear"]')).toBeVisible();
  await expect(forms).toContainText('известно 6 обликов');
});
