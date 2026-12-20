import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1632 (ADR 0105): the first class beyond the four. One fighter of a book that has
 * two becomes a Barbarian: the card knows the class — its rages, the Berserker's dice, the armour
 * class without armour — and in a book without arms the rage is «Напор».
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('a Barbarian’s card has the class’s features under the book’s own names', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(crown);
  await expect(page.locator('.shelf-book[data-book="marrow-crown"]')).toBeVisible();

  await page.goto('/#player-marrow-crown-yar-osok');
  await expect(page.locator('.player')).toContainText('Варвар, 3 уровень · Путь берсерка');
  // Unarmored Defense: 10 + Dexterity 2 + Constitution 3.
  await expect(page.locator('.vital.shield b')).toHaveText('15');
  await expect(page.locator('.vital.hp small')).toHaveText('из 35');

  // The book's heroes bear no arms: the rage is «Напор», three a day at the third level.
  const rage = page.locator('[data-feature="rage"]');
  await expect(rage.locator('h3')).toHaveText('Напор');
  await expect(rage).toContainText('+2 к урону оружием на Силе');
  await expect(rage.locator('.feature-uses')).toHaveAccessibleName('Напор: осталось 3 из 3');
  const frenzy = page.locator('[data-feature="frenzy"]');
  await expect(frenzy.locator('h3')).toContainText('Разгон');
  await expect(frenzy.locator('h3 .feature-from')).toHaveText('Путь берсерка');
  await expect(frenzy.getByRole('button', { name: /Разгон/ })).toBeVisible();
  await expect(page.locator('[data-feature="reckless-attack"] h3')).toHaveText('Безоглядный удар');
  await expect(page.locator('.player')).not.toContainText('Ярость');

  // A wizard's spells are not a Barbarian's.
  await expect(page.getByRole('heading', { name: 'Заклинания' })).toHaveCount(0);
});

test('the book still has a fighter, and the DM sees the Barbarian among its heroes', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(crown);
  await expect(page.locator('.shelf-book[data-book="marrow-crown"]')).toBeVisible();
  await page.goto('/#dm-marrow-crown');
  const who = page.getByRole('group', { name: 'Кто играет' });
  await expect(who.getByRole('button', { name: /Варвар$/ })).toHaveCount(1);
  await expect(who.getByRole('button', { name: /Воин$/ })).toHaveCount(1);
  // The four the book offers first are its first four trades: the Barbarian waits to be picked.
  await expect(who.getByRole('button', { name: /Варвар$/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await who.getByRole('button', { name: /Варвар$/ }).click();
  await expect(
    page
      .getByRole('group', { name: 'Сколько игроков за столом' })
      .getByRole('button', { name: '5' }),
  ).toHaveAttribute('aria-pressed', 'true');
});
