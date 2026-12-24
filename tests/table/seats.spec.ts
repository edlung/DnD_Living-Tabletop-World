import { expect, test } from '@playwright/test';

import { linkedPhone, openHero } from './hero-phone.ts';
import { heroCode, openBook } from './the-book.ts';

/**
 * Handing the heroes out: the hero's page says whose phone is there; two phones that opened one
 * hero are said to the master and to both phones; a player's device keeps «Мои герои» on its
 * shelf, so a closed sheet is found again without the master's code.
 */
test('the hero’s page says whose phone is there, and two phones on one hero are warned', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  const seat = page.locator('.leaf.r .hero-seat');
  await expect(seat).toHaveText('Телефон игрока не на связи');
  const code = await heroCode(page);

  const one = await linkedPhone(browser, code);
  await expect(seat).toHaveText('Телефон игрока на связи', { timeout: 10_000 });
  await expect(one.locator('.hand-notice')).toBeHidden();

  const two = await linkedPhone(browser, code);
  await expect(seat).toHaveText('Героя открыли два телефона', { timeout: 10_000 });
  await expect(page.locator('.toast').last()).toContainText(
    'Героя «Финн Меднолист» открыли два телефона',
  );
  for (const phone of [one, two])
    await expect(phone.locator('.hand-notice')).toContainText(
      'Этого героя открыл ещё один телефон',
      { timeout: 10_000 },
    );
  await one.context().close();
  await two.context().close();
  expect(errors).toEqual([]);
});

test('the code on the hero’s page is large enough to be read where it stands', async ({ page }) => {
  await openBook(page);
  await openHero(page, 'finn');
  const box = await page.locator('.leaf.r .qr-open svg.qr').boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(200);
});

test('a player’s device keeps «Мои герои» on its shelf', async ({ page }) => {
  await page.goto('/#start');
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible();
  await expect(page.locator('.is-mine')).toHaveCount(0);
  await page.goto('/#player-lighthouse-tess');
  await expect(page.locator('.p-name h1')).toHaveText('Тэс Быстрый Стежок');
  await page.goto('/#player-lighthouse-finn');
  // Finn's own sheet, not Tess's still on the screen while the book loads.
  await expect(page.locator('.p-name h1')).toHaveText('Финн Меднолист');

  // The hero opened last lies on the first board, with its book; the others stand under it.
  await page.goto('/#start');
  const mine = page.locator('.is-mine');
  await expect(mine.locator('h2')).toHaveText('Финн Меднолист');
  await expect(mine).toContainText('Маяк Между Ветрами');
  const others = mine.locator('.mine-more');
  await others.locator('summary').click();
  await expect(others.locator('li')).toHaveCount(1);
  await others.getByRole('link', { name: 'Тэс Быстрый Стежок' }).click();
  await expect(page.locator('.p-name h1')).toHaveText('Тэс Быстрый Стежок');

  // Taken off the list only when it was asked twice, and for good.
  await page.goto('/#start');
  await expect(mine.locator('h2')).toHaveText('Тэс Быстрый Стежок');
  await others.locator('summary').click();
  await others.getByRole('button', { name: 'Убрать' }).click();
  await expect(others.locator('li')).toHaveCount(1);
  await others.getByRole('button', { name: 'Точно убрать?' }).click();
  await expect(others).toHaveCount(0);
  await page.reload();
  await expect(mine.locator('h2')).toHaveText('Тэс Быстрый Стежок');
  await expect(others).toHaveCount(0);
  await mine.getByRole('button', { name: 'Открыть лист героя' }).click();
  await expect(page.locator('.p-name h1')).toHaveText('Тэс Быстрый Стежок');
});

test('the only hero of a device can be taken off its shelf too', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.p-name h1')).toHaveText('Финн Меднолист');
  await page.goto('/#start');
  const mine = page.locator('.is-mine');
  await mine.getByRole('button', { name: 'Убрать' }).click();
  await mine.getByRole('button', { name: 'Точно убрать?' }).click();
  await expect(mine).toHaveCount(0);
});
