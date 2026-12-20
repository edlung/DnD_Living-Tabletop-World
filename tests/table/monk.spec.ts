import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1633 (ADR 0105): the Monk. A rogue of a book that has two becomes a Monk: bare
 * hands that strike on Dexterity, focus points, an armour class without armour by Wisdom, ten
 * feet more of speed.
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('a Monk’s card strikes with the bare hand and counts its focus', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(crown);
  await expect(page.locator('.shelf-book[data-book="marrow-crown"]')).toBeVisible();

  await page.goto('/#player-marrow-crown-sana-mel');
  await expect(page.locator('.player')).toContainText('Монах, 3 уровень · Воин открытой ладони');
  // Unarmored Defense: 10 + Dexterity 3 + Wisdom 3.
  await expect(page.locator('.vital.shield b')).toHaveText('16');
  const hand = page.locator('.weapon', { hasText: 'Безоружный удар' });
  await expect(hand).toContainText('Атака +5');
  await expect(hand).toContainText('Урон 1к6+3');
  // A staff is a Monk's weapon: on Dexterity too.
  await expect(page.locator('.weapon', { hasText: 'Боевой посох' })).toContainText('Атака +5');

  const focus = page.locator('[data-feature="focus"]');
  await expect(focus.locator('.feature-uses')).toHaveAccessibleName(
    'Очки сосредоточения: осталось 3 из 3',
  );
  await expect(focus).toContainText('Шквал ударов (1 очко)');
  await expect(page.locator('[data-feature="deflect-attacks"]')).toContainText('1к10 + 6');
  await expect(page.locator('[data-feature="open-hand-technique"] .feature-from')).toHaveText(
    'Воин открытой ладони',
  );
});
