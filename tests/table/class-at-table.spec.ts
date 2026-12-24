import { expect, test, type Page } from '@playwright/test';

import { heroWithPhone, openHero, sheetPage } from './hero-phone.ts';
import { heroCode, openBook, phoneAt, press } from './the-book.ts';

/**
 * The class a player chose (ADR 0107): the master gives it on the hero's page, and the page, the
 * hero's code, an open phone and a sheet on the same device follow; the book's own class takes the
 * choice back the same way.
 */
const giveClass = async (page: Page, name: RegExp): Promise<void> => {
  await press(page, '[data-act="hero-class"]');
  await page.getByRole('dialog', { name: 'Класс героя' }).getByRole('button', { name }).click();
  await expect(page.getByRole('dialog', { name: 'Класс героя' })).toHaveCount(0);
};
const classOf = (page: Page) => page.locator('.leaf.r .hero-page .shrine h2 + p');

test('the master makes Finn a Bard, and the phone that opens his code has a Bard’s sheet', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  await expect(classOf(page)).toHaveText('Воин, 3 уровень · Чемпион');

  await press(page, '[data-act="hero-class"]');
  const slip = page.getByRole('dialog', { name: 'Класс героя' });
  await expect(slip.locator('.class-tile')).toHaveCount(12);
  await expect(slip.locator('.class-tile[aria-pressed="true"]')).toContainText('Воин');
  await expect(slip.locator('.class-tile[aria-pressed="true"]')).toContainText('из книги');
  await slip.getByRole('button', { name: /^Бард/ }).click();
  await expect(slip).toHaveCount(0);

  // The book opens again at the same hero, with the class on both leaves.
  await expect(classOf(page)).toHaveText('Бард, 3 уровень · Коллегия знаний');
  await expect(page.locator('.leaf.l [data-act="g-hero"][data-key="finn"]')).toContainText('Бард');
  const code = await heroCode(page);
  expect(code).toMatch(/\.bard-[a-z-]+(~|$)/);

  const phone = await phoneAt(browser, code);
  await expect(phone.locator('.p-name')).toContainText('Бард, 3 уровень');
  await expect(phone.locator('[data-feature="bardic-inspiration"]')).toBeVisible();
  await expect(phone.locator('.spell-book [data-spell="vicious-mockery"]')).toBeVisible();
  await phone.context().close();

  // The book's own class takes the choice off.
  await giveClass(page, /^Воин/);
  await expect(classOf(page)).toHaveText('Воин, 3 уровень · Чемпион');
  expect(await heroCode(page)).not.toContain('.bard-');
  expect(errors).toEqual([]);
});

test('a class chosen on the master’s device opens the same device’s sheet with it', async ({
  page,
}) => {
  await openBook(page);
  await openHero(page, 'tess');
  await giveClass(page, /^Колдун/);
  await expect(classOf(page)).toContainText('Колдун, 3 уровень');
  await page.goto('/#player-lighthouse-tess');
  await expect(page.locator('.p-name')).toContainText('Колдун, 3 уровень');
  await expect(page.locator('[data-feature="pact-magic"]')).toBeVisible();
  await expect(page.locator('.spell-book [data-spell="eldritch-blast"]')).toBeVisible();
});

test('a phone already open follows the class the master gives its hero', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await heroWithPhone(page, browser);
  const name = phone.locator('.p-name');
  await expect(name).toContainText('Воин, 3 уровень');
  await sheetPage(phone, 'diary');
  await expect(phone.locator('.player-level')).toContainText('ведёт мастер', {
    timeout: 15_000,
  });

  await giveClass(page, /^Бард/);
  await expect(name).toContainText('Бард, 3 уровень', { timeout: 15_000 });
  await expect(phone.locator('.keep-note')).toContainText('Мастер дал герою класс: Бард.');
  await sheetPage(phone, 'deeds');
  await expect(phone.locator('[data-feature="bardic-inspiration"]')).toBeVisible();
  // The phone keeps it: opened again by the same code, the sheet is the Bard's.
  await phone.reload();
  await expect(name).toContainText('Бард, 3 уровень');

  await giveClass(page, /^Воин/);
  await expect(name).toContainText('Воин, 3 уровень', { timeout: 15_000 });
  await phone.context().close();
});
