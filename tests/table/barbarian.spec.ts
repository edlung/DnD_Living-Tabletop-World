import { expect, test } from '@playwright/test';

import { openBook, tab } from './the-book.ts';
import { armour, crownOnShelf, trade } from './phone-sheet.ts';

/**
 * A class beyond the four (ADR 0105): one fighter of a book that has two becomes a Barbarian. The
 * sheet knows the class — its rages, the Berserker's dice, the armour class without armour — and in a
 * book without arms the rage is «Напор».
 */
test('a Barbarian’s sheet has the class’s features under the book’s own names', async ({
  page,
}) => {
  const crown = await crownOnShelf(page);
  await page.goto(`/#player-${crown}-yar-osok`);
  await expect(trade(page)).toHaveText('Варвар, 3 уровень. Путь берсерка');
  // Unarmored Defense: 10 + Dexterity 2 + Constitution 3.
  await expect(armour(page)).toHaveText('15');
  await expect(page.locator('.hp-note small').first()).toHaveText('из 35');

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

test('the book still has a fighter, and the Barbarian waits among its heroes to be picked', async ({
  page,
}) => {
  const crown = await crownOnShelf(page);
  const errors = await openBook(page, crown);
  // The four the book offers first are its first four trades.
  const barbarian = page.locator('.who-list [data-key="yar-osok"]');
  await expect(barbarian).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.who-list [aria-pressed="true"]')).toHaveCount(4);
  await barbarian.click();
  await expect(page.locator('.who-list [data-key="yar-osok"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.seat-count [data-size="5"]')).toHaveClass(/\bon\b/);

  await tab(page, 'heroes');
  const rows = page.locator('.leaf.l [data-act="g-hero"]');
  await expect(rows).toHaveCount(5);
  await expect(rows.filter({ hasText: /Варвар,/ })).toHaveCount(1);
  await expect(rows.filter({ hasText: /Воин,/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('whoever seats the table sees each hero’s trade before picking', async ({ page }) => {
  const crown = await crownOnShelf(page);
  await openBook(page, crown);
  const who = page.locator('.who-list');
  await expect(who.locator('[data-key="yar-osok"]')).toHaveAccessibleName(/Варвар/);
  await expect(who.getByRole('button', { name: /Воин/ })).toHaveCount(1);
});
