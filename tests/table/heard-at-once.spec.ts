import { expect, test, type Page } from '@playwright/test';

import { calm, tvWindow, turns } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { fight, heroCode, openBook, phoneAt, press, seen, still, tab } from './the-book.ts';

/**
 * What one screen knows the others hear (work-orders/GRIMOIRE_8, what a helper stumbled on): a hero let
 * go, a name given on a phone, a spell cast there; and another class is no wound.
 */
test.use(calm);

async function newHero(page: Page, name: string, trade: string): Promise<void> {
  await tab(page, 'gather');
  await press(page, '[data-act="g-guest"]:not([data-key])');
  await page.locator('[data-guest="name"]').fill(name);
  await press(page, `[data-act="g-guest-class"][data-class="${trade}"]`);
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.hero-page h2')).toHaveText(name);
  await still(page);
}

test('a hero let go is told so on the phone, and may be taken back', async ({ page, browser }) => {
  const errors = await openBook(page);
  await newHero(page, 'Борода', 'fighter');
  await expect(page.locator('.toast').last()).toContainText('Героев теперь 5');
  const phone = await phoneAt(browser, await heroCode(page, 'Борода'), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await press(page, '.hero-page [data-act="g-guest"]');
  await press(page, '[data-act="g-guest-off"]');
  await press(page, '[data-act="g-guest-off"]');
  await expect(page.locator('.leaf.l .facesl')).not.toContainText('Борода');
  await expect(phone.locator('.keep-note')).toContainText('Мастер отпустил этого героя', {
    timeout: 20_000,
  });
  // A regret in time: the same hero, under the same key, so the same phone.
  await press(page, '[data-act="g-guest-back"]');
  await expect(page.locator('.hero-page h2')).toHaveText('Борода');
  await expect(page.locator('.leaf.l .facesl li')).toHaveCount(5);
  await expect(page.locator('[data-act="g-guest-back"]')).toHaveCount(0);
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('a name from the phone stands on the TV at once, and the longest one keeps to the head', async ({
  page,
  context,
  browser,
}) => {
  await openBook(page);
  await tab(page, 'heroes');
  const phone = await phoneAt(browser, await heroCode(page), calm.contextOptions);
  await waitForLinkedPhone(phone);
  const tv = await tvWindow(context);
  await tab(page, 'gather');
  await press(page, '[data-act="g-seats"]');
  await expect(tv.locator('.t-card').first()).toContainText('Финн');
  await phone.locator('.p-tabs [data-page="diary"]').click();
  await phone.locator('[data-sheet="name"]').click();
  // The name is there to be changed, not to be typed anew.
  await expect(phone.locator('.hero-called')).toHaveValue('Финн Меднолист');
  await phone.locator('.hero-called').fill('Искра Огнехвостая Певунья с Большой Осени');
  await phone.locator('[data-p="name-save"]').click();
  await expect(tv.locator('.t-card').first()).toContainText('Искра Огнехвостая', {
    timeout: 20_000,
  });
  // Three lines at most: the name stays under the top edge, the press under it over the bookmarks.
  const name = await phone.locator('.p-name h1').boundingBox();
  const press_ = await phone.locator('.p-name [data-label="Инициатива"]').boundingBox();
  const tabs = await phone.locator('.p-tabs').boundingBox();
  expect(name?.y ?? -1).toBeGreaterThanOrEqual(0);
  expect((press_?.y ?? 999) + (press_?.height ?? 0)).toBeLessThanOrEqual((tabs?.y ?? 0) + 2);
  await phone.context().close();
});

test('a spell cast on the phone is told in the fight, and another class wounds nobody', async ({
  page,
  context,
  browser,
}) => {
  const errors = await openBook(page);
  await newHero(page, 'Искра', 'wizard');
  const phone = await phoneAt(browser, await heroCode(page, 'Искра'), calm.contextOptions);
  await waitForLinkedPhone(phone);
  const tv = await tvWindow(context);
  await tab(page, 'story');
  await fight(page);
  const spell = phone.locator('.spell-book [data-p="cast"]:not([disabled])').first();
  await expect(phone.locator('.p-tabs [data-page="field"]')).toBeVisible({ timeout: 20_000 });
  // The hero's own turn opens the field: when it begins between two presses, the page is asked anew.
  await expect(async () => {
    await phone.locator('.p-tabs [data-page="deeds"]').click();
    await spell.click({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  const circles = phone.locator('.cast-circles button');
  if (await circles.count()) await circles.first().click();
  await expect(phone.locator('.cast-said')).toContainText('Ячейка');
  await expect(page.locator('.bk')).toContainText('Искра творит «', { timeout: 15_000 });
  await expect(tv.locator('.tv-words')).toContainText('Искра творит «', { timeout: 15_000 });

  // A wizard becomes a fighter in the middle of it: more hit points, and nobody was hurt.
  await tab(page, 'heroes');
  await press(page, '.leaf.l [data-act="g-hero"][data-key="own-1"]');
  await press(page, '.hero-page [data-act="g-guest"]');
  await press(page, '[data-act="g-guest-class"][data-class="sorcerer"]');
  await press(page, '[data-act="g-guest-keep"]');
  // The master stays at the hero's page, though a fight goes on.
  await expect(page.locator('.hero-page h2')).toHaveText('Искра');
  await expect(page.locator('.toast').last()).toContainText('Лист героя переписан');
  await expect(phone.locator('.p-name')).toContainText('Чародей', { timeout: 20_000 });
  await expect(phone.locator('.keep-note')).toContainText('Теперь это чародей');
  await tab(page, 'story');
  await expect(turns(page).first()).toBeVisible();
  await press(page, '[data-act="fight-log"]');
  await expect(seen(page, '.fight-log').first()).not.toContainText('на телефоне −');
  expect(errors).toEqual([]);
  await phone.context().close();
});
