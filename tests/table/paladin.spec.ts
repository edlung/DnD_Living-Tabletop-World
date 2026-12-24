import { expect, test } from '@playwright/test';

import { armour, crownOnShelf, trade } from './phone-sheet.ts';

/**
 * The Paladin (ADR 0105). A cleric of a book that has two becomes a Paladin: heavy armour, the
 * hands' store of healing, the Channel Divinity and the class's own spells, cast with Charisma from
 * a half-caster's slots.
 */
test('a Paladin’s sheet has the hands, the channel and the class’s spells', async ({ page }) => {
  const crown = await crownOnShelf(page);
  await page.goto(`/#player-${crown}-oles-kray`);
  await expect(trade(page)).toHaveText('Паладин, 3 уровень. Клятва преданности');
  // Chain mail under the book's plain name, and no shield: none is drawn.
  await expect(armour(page)).toHaveText('16');
  await expect(
    page.locator('.items .item', { hasText: 'Защищает как тяжёлый доспех' }),
  ).toHaveCount(1);

  const hands = page.locator('[data-feature="lay-on-hands"]');
  await expect(hands).toContainText('Запас 15 хитов');
  await expect(hands.locator('.feature-uses')).toHaveAccessibleName(
    'Наложение рук: осталось 3 из 3',
  );
  await expect(
    page.locator('[data-feature="channel-divinity"] .feature-uses'),
  ).toHaveAccessibleName('Божественный канал: осталось 2 из 2');
  await expect(page.locator('[data-feature="sacred-weapon"] .feature-from')).toHaveText(
    'Клятва преданности',
  );
  // The book bears no arms: the smite has its plain name, as a feature and as a spell's use.
  await expect(page.locator('[data-feature="paladins-smite"] h3')).toHaveText('Решающий удар');

  // The class's spells, beside the two the build names.
  await expect(page.getByRole('heading', { name: 'Заклинания' })).toBeVisible();
  for (const spell of ['Благословение', 'Щит веры', 'Лечение ран', 'Защита от зла и добра'])
    await expect(page.locator('.spell-book')).toContainText(spell);
});
