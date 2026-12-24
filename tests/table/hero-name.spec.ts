import { expect, test } from '@playwright/test';

import { heroWithPhone, openHero, sheetPage } from './hero-phone.ts';
import { heroCode, openBook, phoneAt, press } from './the-book.ts';

/**
 * The name a player chose and the table's level are the master's to write (ADR 0091): both reach an
 * open phone over the relay, and ride in the hero's code for a phone that opens later or has no
 * link.
 */
test('the master names a hero and leads the level; the phone follows', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  const title = page.locator('.leaf.r .hero-page h2');
  const own = (await title.innerText()).trim();
  const phone = await heroWithPhone(page, browser);
  const name = phone.locator('.p-name h1');
  await expect(name).toHaveText(own);
  await sheetPage(phone, 'diary');
  // The book's word comes soon after the sheet opens: the level is the master's from then on.
  const level = phone.getByRole('group', { name: 'Уровень героя' });
  await expect(level).toContainText('ведёт мастер', { timeout: 15_000 });
  await expect(level.getByRole('button')).toHaveCount(0);

  // A name: written on the hero's page, shown there and on the phone.
  await press(page, '[data-act="hero-rename"]');
  const slip = page.getByRole('dialog', { name: 'Имя героя' });
  await slip.getByRole('textbox').fill('Рыжая Борода');
  await slip.getByRole('button', { name: 'Сохранить' }).click();
  await expect(title).toHaveText('Рыжая Борода');
  await expect(name).toHaveText('Рыжая Борода', { timeout: 15_000 });
  await expect(phone.locator('.keep-note')).toContainText('Имя героя за этим столом: Рыжая Борода');

  // The level: raised beside the heroes, followed by the phone.
  await page.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(level.getByRole('heading')).toHaveText('Уровень 4', { timeout: 15_000 });
  await expect(phone.locator('.keep-note')).toContainText('Мастер ведёт уровень стола: теперь 4');
  await phone.context().close();

  // A phone that opens later, with no book to hear: the code carries the name and the level.
  const named = await heroCode(page);
  expect(named).toMatch(/\.4\.[A-Za-z0-9_-]+~/);
  const other = await phoneAt(browser, named.slice(0, named.lastIndexOf('~')));
  await expect(other.locator('.p-name h1')).toHaveText('Рыжая Борода');
  await sheetPage(other, 'diary');
  await expect(other.locator('.player-level b')).toHaveText('4');
  await expect(other.getByRole('button', { name: 'Уровень выше' })).toBeVisible();
  await other.context().close();

  // The book's own name comes back with one press.
  await press(page, '[data-act="hero-rename"]');
  await page.getByRole('button', { name: 'Вернуть имя из книги' }).click();
  await expect(title).toHaveText(own);
  expect(errors).toEqual([]);
});
