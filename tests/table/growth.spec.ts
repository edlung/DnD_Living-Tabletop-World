import { expect, test, type Locator, type Page } from '@playwright/test';

import { heroWithPhone, linkedPhone, openHero, sheetPage } from './hero-phone.ts';
import { begin, heroCode, openBook, press, still, tab } from './the-book.ts';

/**
 * A hero's path and the words between heroes (ADR 0114): the player walks the path on the sheet,
 * the master sees it on the hero's spread and beside the scenes where it can be played; the book
 * and the sheets hear each other, a new phone gets everything back, and the TV shows none of it.
 */
const write = async (slip: Locator, words: string): Promise<void> => {
  await slip.getByRole('textbox').fill(words);
  await slip.locator('.is-primary').click();
};
const pathOn = (phone: Page) => phone.locator('[data-growth="path"]');
const wordWith = (page: Page, name: string) =>
  page.locator('.growth-pact', { has: page.locator('summary b', { hasText: name }) });
const inBook = (page: Page) => page.locator('.leaf.l [data-growth-part^="page:"]');

test('a player walks a path on the sheet: the deed, the technique once, the experience handed on', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-finn');
  await sheetPage(page, 'diary');
  const path = pathOn(page);
  await page.locator('[data-jump="path"]').click();
  await expect(path.getByRole('heading', { name: 'Зодчий' })).toBeInViewport();
  await expect(path.getByRole('button', { name: 'Выбрать путь' })).toHaveCount(0);

  await path.getByRole('button', { name: 'Записать поступок' }).first().click();
  const sheet = page.locator('.growth-sheet');
  // Nothing written: the sheet says so and stays.
  await sheet.locator('.is-primary').click();
  await expect(sheet.locator('.sheet-warn')).not.toBeEmpty();
  await write(sheet, 'Разобрал свой ящик, чтобы дети перешли канаву.');
  await expect(sheet).toHaveCount(0);
  await path.getByRole('button', { name: 'Выбрать путь' }).click();
  await expect(path.getByRole('heading', { name: 'Пробный пролёт' })).toBeVisible();

  await path.getByRole('button', { name: 'Отметить приём' }).click();
  await write(sheet, 'Доска выдержала первый груз.');
  await path.getByRole('button', { name: 'Записать, кому' }).click();
  await write(sheet, 'Девочке с причала.');
  await expect(path.locator('.growth-steps .is-done')).toHaveCount(4);
  await expect(path.getByRole('button', { name: 'Отметить приём' })).toHaveCount(0);

  // Kept on the phone; a step back asks first and takes the last record only.
  await page.reload();
  await sheetPage(page, 'diary');
  await expect(path).toContainText('Девочке с причала.');
  await path.getByRole('button', { name: 'Убрать последнюю запись' }).click();
  await page.getByRole('button', { name: 'Убрать', exact: true }).click();
  await expect(path.locator('.growth-steps .is-done')).toHaveCount(3);
  await expect(path).toContainText('Доска выдержала первый груз.');
  // The words taken back wait on their sheet.
  await path.getByRole('button', { name: 'Записать, кому' }).click();
  await expect(sheet.getByRole('textbox')).toHaveValue('Девочке с причала.');
});

test('the book and the sheets hear each other, and the TV shows none of it', async ({
  page,
  browser,
}) => {
  test.slow();
  const errors = await openBook(page);
  const finn = await heroWithPhone(page, browser, 'finn');
  const code = await heroCode(page);
  const tess = await heroWithPhone(page, browser, 'tess');
  for (const phone of [finn, tess]) await sheetPage(phone, 'diary');
  const tv = await page.context().newPage();
  await tv.goto('/#tv-lighthouse');

  // The evening goes on: what the sheet writes down reaches the book and its chronicle.
  await page.bringToFront();
  await tab(page, 'gather');
  await begin(page);
  await pathOn(finn).getByRole('button', { name: 'Записать поступок' }).first().click();
  await write(finn.locator('.growth-sheet'), 'Разобрал свой ящик, чтобы дети перешли канаву.');
  const toast = page.locator('.toast', { hasText: 'Финн' });
  await expect(toast).toContainText('пора выбрать путь', { timeout: 15_000 });
  await toast.getByRole('button', { name: 'Открыть' }).click();
  await still(page);
  await expect(inBook(page)).toContainText('Разобрал свой ящик');

  // The master chooses with the player: the sheet follows.
  await inBook(page).getByRole('button', { name: 'Выбрать путь' }).click();
  await expect(pathOn(finn).locator('.is-taken')).toContainText('Пробный пролёт', {
    timeout: 15_000,
  });

  // A word given on one sheet comes to the other through the book.
  await wordWith(finn, 'Тэс').locator('summary').click();
  await wordWith(finn, 'Тэс').getByRole('button', { name: 'Записать уговор' }).click();
  await write(finn.locator('.growth-sheet'), 'Ждать друг друга на повороте.');
  await expect(wordWith(tess, 'Финн')).toContainText('Ждать друг друга на повороте.', {
    timeout: 15_000,
  });
  await wordWith(tess, 'Финн').locator('summary').click();
  await wordWith(tess, 'Финн').getByRole('button', { name: 'Слово сдержали' }).click();
  await write(tess.locator('.growth-sheet'), 'Тэс вернулась с полпути.');
  await expect(wordWith(finn, 'Тэс')).toHaveAttribute('data-stage', 'move', { timeout: 15_000 });

  // A step taken back on the sheet is drawn in the book, and is no news for the chronicle.
  await pathOn(finn).getByRole('button', { name: 'Отметить приём' }).click();
  await write(finn.locator('.growth-sheet'), 'Мост выдержал тележку.');
  await expect(inBook(page)).toContainText('Мост выдержал тележку.', { timeout: 15_000 });
  await pathOn(finn).getByRole('button', { name: 'Убрать последнюю запись' }).click();
  await finn.getByRole('button', { name: 'Убрать', exact: true }).click();
  await expect(inBook(page)).not.toContainText('Мост выдержал тележку.', { timeout: 15_000 });

  // Another phone with nothing kept gets the whole path from the book.
  const again = await linkedPhone(browser, code);
  await sheetPage(again, 'diary');
  await expect(pathOn(again).locator('.is-taken')).toContainText('Пробный пролёт', {
    timeout: 15_000,
  });
  await expect(wordWith(again, 'Тэс')).toContainText('Тэс вернулась с полпути.');

  // The chronicle holds it in the table's words; the TV has heard nothing.
  await tab(page, 'journal');
  const annals = page.locator('.leaf.l .annals');
  await expect(annals).toContainText('Разобрал свой ящик');
  await expect(annals.getByText('Финн выбирает путь «Зодчий».')).toHaveCount(1);
  await expect(tv.locator('body')).not.toContainText('Зодчий');
  await expect(tv.locator('body')).not.toContainText('Разобрал');
  for (const phone of [finn, tess, again]) await phone.context().close();
  expect(errors).toEqual([]);
});

test('a deed the line dropped goes to the book again by itself', async ({ page, browser }) => {
  const errors = await openBook(page);
  const finn = await heroWithPhone(page, browser, 'finn');
  await sheetPage(finn, 'diary');
  await finn.evaluate(() => {
    const real = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const body = typeof init?.body === 'string' ? init.body : '';
      if (document.body.dataset['lost'] || !body.includes('Разобрал свой ящик'))
        return real(input, init);
      document.body.dataset['lost'] = 'once';
      return Promise.reject(new DOMException('The line stalled', 'TimeoutError'));
    };
  });
  await pathOn(finn).getByRole('button', { name: 'Записать поступок' }).first().click();
  await write(finn.locator('.growth-sheet'), 'Разобрал свой ящик, чтобы дети перешли канаву.');
  await press(page, '.hero-page [data-act="growth"]');
  await expect(page.locator('.leaf.l')).toContainText('Разобрал свой ящик', { timeout: 20_000 });
  await expect(finn.locator('body')).toHaveAttribute('data-lost', 'once');
  expect(errors).toEqual([]);
  await finn.context().close();
});

test('the book offers a path where it can be played, and the last evening closes it', async ({
  page,
}) => {
  const errors = await openBook(page);
  await openHero(page, 'finn');
  await press(page, '.leaf.r [data-act="growth"][data-g="open"]');
  await expect(page.getByRole('heading', { name: 'Сцена на выбор мастера' })).toBeVisible();

  // From the spread to a scene where the deed fits; there the book says whose it is.
  const where = page.locator('.leaf.r .growth-where').first();
  const scene = await where.locator('b').innerText();
  await where.click();
  await still(page);
  const title = page.locator('.leaf.l .scenehead');
  await expect(title).toHaveText(scene);
  const chance = page.locator('.leaf.r .growth-chance', { hasText: 'Финн · поступок' });
  await chance.first().getByRole('button', { name: 'Записать поступок' }).click();
  await write(page.locator('.growth-slip'), 'Показал соседке, как держать рубанок.');
  // Written beside the scene: the page does not turn, and the offer is gone.
  await expect(chance).toHaveCount(0);
  await expect(title).toHaveText(scene);

  // The last evening reads the story back.
  await tab(page, 'contents');
  await press(page, '.toc li:last-child [data-act="g-evening"]');
  await press(page, '.tocs li:last-child button');
  const closing = page.locator('.leaf.r .growth-close', { hasText: 'Финн' });
  await expect(closing).toContainText('Показал соседке, как держать рубанок.');
  await expect(closing).toContainText(scene);
  expect(errors).toEqual([]);
});
