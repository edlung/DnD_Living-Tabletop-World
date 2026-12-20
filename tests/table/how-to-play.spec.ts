import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1480: a way in for a table that plays for the first time. The DM's book has «Как
 * вести игру» — reached from the title page, the contents and the reference's bookmark — and the
 * hero's card has «Как играть» beside «Вдохновение».
 */
test('the DM’s book has «Как вести игру», reached from the title page and the contents', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Ведёте впервые? Как вести игру' }).click();
  const dm = page.locator('.dm');
  await expect(dm.getByRole('heading', { name: 'Как вести игру', level: 2 })).toBeVisible();
  for (const part of [
    'Круг игры',
    'Бросок к20',
    'Если бросок провален',
    'Бой за минуту',
    'Отдых',
    'Когда не знаете правила',
    'Десять минут до первого вечера',
  ])
    await expect(dm.getByRole('heading', { name: part })).toHaveCount(1);
  await expect(dm).toContainText('10 — легко, 15 — средне, 20 — трудно');

  // The same spread from the contents, and one page after the reference's own.
  await page.locator('[data-act="contents"], .bookmark.is-contents').first().click();
  await page.locator('.toc.parts button', { hasText: 'Как вести игру' }).click();
  await expect(dm.getByRole('heading', { name: 'Как вести игру', level: 2 })).toBeVisible();
  await page.locator('.bookmark[data-part="reference"]').click();
  await expect(dm.getByRole('heading', { name: 'Слухи' })).toBeVisible();
  await expect(dm).toContainText('Подробнее — на следующем развороте');
});

test('the hero’s card explains itself: «Как играть»', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-finn');
  const chip = page.getByRole('button', { name: 'Как играть' });
  await chip.click();
  const sheet = page.getByRole('dialog', { name: 'Как играть' });
  await expect(sheet).toContainText('Что нажимать');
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
