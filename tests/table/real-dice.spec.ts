import { expect, test } from '@playwright/test';

import {
  acting,
  endFight,
  figure,
  hitPoints,
  next,
  slip,
  startFight,
  turns,
  typed,
} from './fight-hand.ts';
import { openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * A table without phones that throws its own dice (found 2026-12-24 by a master of the old school): a
 * check takes the sum said aloud, wounds stay with the hero after the fight and are mended on the
 * hero's page, a fallen hero throws against death, a held spell asks for its save.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('a check takes the sum a player says, and lets it be put right', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'story');
  await tool(page, 'check');
  await press(page, '[data-act="g-who"] >> nth=0');
  await press(page, '[data-act="g-who"] >> nth=1');
  await expect(seen(page, '[data-act="g-ask"]')).toContainText(/^Позвать бросать: .+ и .+/);
  await press(page, '[data-act="g-ask"]');
  // This table counts for itself: the sum is written, not the die.
  await press(page, '[data-act="g-told"][data-way="sum"]');
  const sums = page.locator('[data-told]');
  await expect(sums).toHaveCount(2);
  await sums.first().fill('17');
  await sums.first().press('Enter');
  await expect(page.locator('.rolls strong.good')).toHaveText('17');
  await sums.first().fill('4');
  await sums.first().press('Enter');
  await expect(page.locator('.fate')).toContainText('Успех:');
  // Misheard: the number is taken back, and the hero answers again.
  await press(page, '[data-act="g-throw-again"] >> nth=1');
  await expect(sums).toHaveCount(1);
  await sums.first().fill('15');
  await sums.first().press('Enter');
  await expect(page.locator('.fate')).toHaveText('Успех');
  expect(errors).toEqual([]);
});

test('wounds stay with a hero without a phone, and are mended on the hero’s page', async ({
  page,
}) => {
  const errors = await startFight(page);
  await figure(page, 'party').click();
  const name = await slip(page).locator('h3').innerText();
  const whole = Number((await hitPoints(page).innerText()).split('/')[1]);
  await typed(page, 'damage', '7');
  await endFight(page);
  await expect(page.locator('.sum-table')).toContainText(`${String(whole - 7)} / ${String(whole)}`);
  await press(page, '[data-act="fight-close"]');
  await tab(page, 'heroes');
  await press(page, `.leaf.l [data-act="g-hero"]:has-text("${name}")`);
  const mend = page.locator('.mend-row', { has: page.locator('[name="by"]') });
  await expect(mend).toContainText(`Хиты ${String(whole - 7)} из ${String(whole)}`);
  await mend.locator('input').fill('3');
  await press(page, '[data-act="g-mend"][data-by="1"]');
  await expect(mend).toContainText(`Хиты ${String(whole - 4)} из ${String(whole)}`);
  // A night heals, with nobody's phone at the table.
  await tool(page, 'rest');
  await press(page, '[data-act="g-rest"][data-long="1"]');
  await tab(page, 'heroes');
  // Another hero may have as many by nature: it is this one who is asked about.
  await expect(page.locator('.leaf.l .facesl li', { hasText: name })).toContainText(
    `${String(whole)} / ${String(whole)}`,
  );
  expect(errors).toEqual([]);
});

test('a fallen hero throws against death, and a held spell asks for its save', async ({ page }) => {
  await page.goto('/#start');
  const errors = await startFight(page);
  await figure(page, 'party', 1).click();
  await slip(page).locator('[data-act="fight-concentrate"]').click();
  await typed(page, 'damage', '4');
  const vigil = slip(page).locator('.slip-vigil');
  await expect(vigil).toContainText('держит заклинание');
  await expect(vigil).toContainText('Сл 10');
  await vigil.locator('[data-how="lost"]').click();
  await expect(slip(page).locator('[data-act="fight-concentrate"]')).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await figure(page, 'party', 0).click();
  await typed(page, 'damage', '99');
  const id = await figure(page, 'party', 0).getAttribute('data-id');
  const dying = slip(page).locator('.slip-vigil');
  // On a gentle book there is no such throw; the Lighthouse keeps to the rules.
  await expect(dying).toContainText('Спасброски от смерти');
  await dying.locator('[data-how="fail"]').click();
  await dying.locator('[data-how="ok"]').click();
  await expect(dying.locator('.is-ok .on')).toHaveCount(1);
  await dying.locator('[data-how="ok"]').click();
  await dying.locator('[data-how="ok"]').click();
  await expect(dying).toHaveAttribute('data-state', 'stable');
  // The turns go on, and the fallen one is still in them.
  await next(page);
  await expect(acting(page)).toBeVisible();
  await expect(turns(page).locator(`[data-id="${id ?? ''}"]`)).toHaveCount(1);
  expect(errors).toEqual([]);
});
