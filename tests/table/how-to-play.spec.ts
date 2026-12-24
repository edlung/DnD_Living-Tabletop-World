import { expect, test } from '@playwright/test';

import { openBook, press, seen, tab } from './the-book.ts';
import { leaf } from './phone-sheet.ts';

/**
 * A way in for a table that plays for the first time: the master's book has «Как вести игру», and
 * the hero's sheet has «Как играть», said on the first minute and kept among the diary's pages.
 */
test('the master’s book has «Как вести игру», reached from the rules and from the reminder', async ({
  page,
}) => {
  const errors = await openBook(page);
  await tab(page, 'rules');
  await press(page, '.leaf.l [data-act="g-tab"][data-tab="school"]');
  const book = page.locator('.bk.at-school');
  await expect(book.getByRole('heading', { name: 'Как вести игру', level: 2 })).toBeVisible();
  // The round of play is five steps; then what a first evening stumbles on, each once.
  await expect(book.locator('.how-goes li')).toHaveCount(5);
  await expect(book.locator('.how-goes')).toContainText('Что вы делаете?');
  for (const part of ['Если проверка не вышла', 'Если вы не знаете правила'])
    await expect(book.getByRole('heading', { name: part })).toHaveCount(1);
  for (const word of [
    'к20',
    'Проверка',
    'Спасбросок',
    'КД',
    'Хиты',
    'Преимущество',
    'Бой за минуту',
  ])
    await expect(book.locator('.law dt', { hasText: new RegExp(`^${word}$`) })).toHaveCount(1);

  // The rules by hand are one press back, with the difficulties, a turn, the rests and nought.
  await press(page, '.leaf.r [data-act="g-tab"][data-tab="rules"]');
  const law = page.locator('.leaf.l .law');
  for (const word of ['Сложность', 'Ход в бою', 'Отдых', 'На нуле хитов'])
    await expect(law.locator('dt', { hasText: new RegExp(`^${word}$`) })).toHaveCount(1);

  // From «Сбор», before the first evening: how the book works, and the same page from there.
  await tab(page, 'gather');
  await press(page, '[data-act="g-tab"][data-tab="help"]');
  await expect(page.getByRole('heading', { name: 'Памятка' })).toBeVisible();
  await press(page, '[data-act="g-tab"][data-tab="school"]');
  await expect(book.getByRole('heading', { name: 'Как вести игру', level: 2 })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the page a master sees first leads to «Как вести игру» by one press', async ({ page }) => {
  await openBook(page);
  await expect(page.locator('.gather')).toBeVisible();
  await press(page, '[data-act="g-tab"][data-tab="school"]');
  await expect(page.getByRole('heading', { name: 'Как вести игру', level: 2 })).toBeVisible();
});

test('the difficulties are named as the rules name them', async ({ page }) => {
  await openBook(page);
  await tab(page, 'rules');
  await expect(page.locator('.leaf.l .law dd').first()).toHaveText(
    /10 (— )?легко.*15 (— )?средне.*20 (— )?трудно/,
  );
});

test('no line of the rules lies over another', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBook(page);
  await tab(page, 'rules');
  const last = await seen(page, '.leaf.l .law dd').last().boundingBox();
  const way = await seen(page, '.leaf.l [data-tab="school"]').boundingBox();
  expect(way?.y ?? 0).toBeGreaterThanOrEqual((last?.y ?? 0) + (last?.height ?? 0));
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the hero’s sheet explains itself: «Как играть»', async ({ page }) => {
    await page.goto('/#player-lighthouse-finn');
    // The first minute on a phone offers it, and it stays among the diary's pages after.
    await page.locator('.p-welcome [data-sheet="help"]').click();
    const sheet = page.getByRole('dialog', { name: 'Как играть' });
    await expect(sheet).toContainText('Что нажимать');
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);

    await leaf(page, 'diary');
    const chip = page.getByRole('button', { name: 'Как играть' });
    await chip.click();
    // It opens at its top: the first words are in view.
    await expect(sheet.getByRole('heading', { name: 'Как играть' })).toBeInViewport();
    await expect(sheet).toContainText('Класс доспеха');
    await expect(sheet).toContainText('Ваш ход в бою');
    // The whole sheet is reachable on a phone: its last button can be brought into view.
    const done = sheet.getByRole('button', { name: 'Понятно' });
    await done.scrollIntoViewIfNeeded();
    await expect(done).toBeInViewport();
    await done.click();
    await expect(sheet).toHaveCount(0);
    await expect(chip).toBeFocused();
  });

  test('what «Как играть» tells to press is on the sheet', async ({ page }) => {
    await page.goto('/#player-lighthouse-finn');
    await page.locator('.p-welcome [data-sheet="help"]').click();
    const sheet = page.getByRole('dialog', { name: 'Как играть' });
    await expect(sheet).toContainText('Склянка');
    await expect(sheet).not.toContainText('«−» и «+»');
    await expect(sheet).not.toContainText('кнопка «Пауза» вверху');
    await expect(sheet).not.toContainText('Строчка «спас» под нужной характеристикой');
  });
});
