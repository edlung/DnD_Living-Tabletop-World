import { expect, test, type Locator, type Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * A hero's path and the words between heroes (ADR 0114): the player walks the path on the card,
 * the DM sees it on the hero's spread and beside the scenes where it can be played; the book and
 * the cards hear each other, a new phone gets everything back, and the TV shows none of it.
 */
const write = async (slip: Locator, words: string) => {
  await slip.getByRole('textbox').fill(words);
  await slip.locator('.is-primary').click();
};
const pathOn = (phone: Page) => phone.locator('[data-growth="path"]');
const wordWith = (page: Page, name: string) =>
  page.locator('.growth-pact', { has: page.locator('summary b', { hasText: name }) });

test('a player walks a path on the card: the deed, the technique once, the experience handed on', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-finn');
  await page.getByRole('button', { name: 'Путь', exact: true }).click();
  const path = pathOn(page);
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
  await expect(path).toContainText('Девочке с причала.');
  await path.getByRole('button', { name: 'Убрать последнюю запись' }).click();
  await page.getByRole('button', { name: 'Убрать', exact: true }).click();
  await expect(path.locator('.growth-steps .is-done')).toHaveCount(3);
  await expect(path).toContainText('Доска выдержала первый груз.');
  // The words taken back wait on their sheet.
  await path.getByRole('button', { name: 'Записать, кому' }).click();
  await expect(sheet.getByRole('textbox')).toHaveValue('Девочке с причала.');
});

test('the book and the cards hear each other, and the TV shows none of it', async ({
  page,
  browser,
}) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = async (i: number) =>
    (await page.locator('.hero-page').nth(i).locator('svg.qr').getAttribute('data-link')) ?? '';
  const open = async (hero: string) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const phone = await context.newPage();
    await phone.goto(`/${hero.slice(hero.indexOf('#'))}`);
    await waitForLinkedPhone(phone);
    return phone;
  };
  const finnLink = await link(0);
  const finn = await open(finnLink);
  const tess = await open(await link(1));
  const tv = await page.context().newPage();
  await tv.goto('/#tv-lighthouse');

  // The evening goes on: what the card writes down reaches the book and its journal.
  await page.bringToFront();
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).first().click();
  await pathOn(finn).getByRole('button', { name: 'Записать поступок' }).first().click();
  await write(finn.locator('.growth-sheet'), 'Разобрал свой ящик, чтобы дети перешли канаву.');
  const toast = page.locator('.toast', { hasText: 'Финн' });
  await expect(toast).toContainText('пора выбрать путь', { timeout: 15_000 });
  await toast.getByRole('button', { name: 'Открыть' }).click();
  await expect(page.locator('.growth-page')).toContainText('Разобрал свой ящик');

  // The DM chooses with the player: the card follows.
  await page.locator('.growth-page').getByRole('button', { name: 'Выбрать путь' }).click();
  await expect(pathOn(finn).locator('.is-taken')).toContainText('Пробный пролёт', {
    timeout: 15_000,
  });

  // A word given on one card comes to the other through the book.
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

  // A step taken back on the card is drawn in the book, and is no news for the journal.
  const inBook = page.locator('.growth-page');
  await pathOn(finn).getByRole('button', { name: 'Отметить приём' }).click();
  await write(finn.locator('.growth-sheet'), 'Мост выдержал тележку.');
  await expect(inBook).toContainText('Мост выдержал тележку.', { timeout: 15_000 });
  await pathOn(finn).getByRole('button', { name: 'Убрать последнюю запись' }).click();
  await finn.getByRole('button', { name: 'Убрать', exact: true }).click();
  await expect(inBook).not.toContainText('Мост выдержал тележку.', { timeout: 15_000 });

  // Another phone with nothing kept gets the whole path from the book.
  const again = await open(finnLink);
  await expect(pathOn(again).locator('.is-taken')).toContainText('Пробный пролёт', {
    timeout: 15_000,
  });
  await expect(wordWith(again, 'Тэс')).toContainText('Тэс вернулась с полпути.');

  // The journal holds it in the table's words; the TV has heard nothing.
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await expect(page.getByRole('dialog')).toContainText('Разобрал свой ящик');
  await expect(page.getByRole('dialog').getByText('Финн выбирает путь «Зодчий».')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(tv.locator('body')).not.toContainText('Зодчий');
  await expect(tv.locator('body')).not.toContainText('Разобрал');
});

test('the book offers a path where it can be played, and the last evening closes it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  await page
    .getByRole('button', { name: /Путь героя/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Сцена на выбор мастера' })).toBeVisible();

  // From the spread to a scene where the deed fits; there the book says whose it is.
  const where = page.locator('.growth-side .growth-where').first();
  const scene = await where.locator('b').innerText();
  await where.click();
  await expect(page.locator('.scene-title')).toHaveText(scene);
  const chance = page.locator('.growth-chance', { hasText: 'Финн · поступок' }).first();
  await chance.getByRole('button', { name: 'Записать поступок' }).click();
  await write(page.locator('.growth-slip'), 'Показал соседке, как держать рубанок.');
  // Written beside the scene: the spread does not turn, and the offer is gone.
  await expect(page.locator('.scene-title')).toHaveText(scene);
  await expect(page.locator('.growth-chance', { hasText: 'Финн · поступок' })).toHaveCount(0);

  // The last evening reads the story back.
  await page.locator('.bookmark[data-part="world"]').click();
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  const closing = page.locator('.growth-close', { hasText: 'Финн' });
  await expect(closing).toContainText('Показал соседке, как держать рубанок.');
  await expect(closing).toContainText(scene);
});
