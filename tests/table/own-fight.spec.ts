import { expect, test } from '@playwright/test';

import { endFight, tvWindow, turns } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { heroCode, openBook, phoneAt, press, tab, tool } from './the-book.ts';

/**
 * A fight the book did not foresee (ADR 0121): a field, a crowd and how hard it is, chosen by the
 * master; on the TV and on a phone it is a fight like any other, and put away it is gone.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('a brawl the book does not know is laid, seen by all, ended and put away', async ({
  page,
  context,
  browser,
}) => {
  const errors = await openBook(page);
  const phone = await phoneAt(browser, await heroCode(page), { reducedMotion: 'reduce' });
  await waitForLinkedPhone(phone);
  const tv = await tvWindow(context);
  // A fight alone begins no evening: the chronicle has it because the master has begun one.
  await tab(page, 'gather');
  await press(page, '[data-act="g-begin"]');
  await tool(page, 'fight');
  await press(page, '[data-act="g-own-war"][data-own="1"]');
  const brawl = page.locator('.brawl');
  // The seal that lays the field out stands under the card once there is somebody to fight.
  const begin = page.locator('.leaf.r .act [data-act="g-brawl-begin"]');
  await expect(begin).toHaveCount(0);
  await brawl.locator('[data-field]').nth(1).click();
  const kind = brawl.locator('.brawlers li').first();
  const name = await kind.locator('span').innerText();
  await kind.getByRole('button', { name: /^Больше/ }).click();
  await kind.getByRole('button', { name: /^Больше/ }).click();
  await expect(kind.locator('output')).toHaveText('2');
  await brawl.getByRole('button', { name: 'стычка' }).click();
  await expect(brawl.locator('.fight-gauge')).toContainText('малую часть');
  await begin.click();

  const heroes = await page.locator('.bk .tents li.side-party').count();
  await expect(turns(page)).toHaveCount(heroes + 2);
  await expect(page.locator('.bk .tents')).toContainText(name.split(' ')[0] ?? '');
  await expect(tv.locator('.tv')).toHaveAttribute('data-view', 'fight');
  await expect(tv.locator('.tv-words .tents li')).toHaveCount(heroes + 2);
  await phone.locator('.p-tabs [data-page="field"]').click();
  await expect(phone.locator('.f-board .ground')).toBeVisible();
  // Both have a face there, the second of a kind too.
  await expect(phone.locator('.f-board .side-hostile img')).toHaveCount(2);

  // The book closed and opened again goes on with it.
  await page.reload();
  await expect(turns(page)).toHaveCount(heroes + 2);
  await endFight(page);
  await press(page, '[data-act="fight-close"]');
  await tab(page, 'journal');
  await expect(page.locator('.annals')).toContainText('Бой не по книге окончен');
  await tab(page, 'story');
  await tool(page, 'fight');
  await expect(page.locator('.fields [data-key^="own-"]')).toHaveCount(0);
  expect(errors).toEqual([]);
  await phone.context().close();
});
