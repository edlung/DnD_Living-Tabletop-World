import { expect, test, type Page } from '@playwright/test';

import { calm, tvWindow, turns } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { fight, heroCode, openBook, phoneAt, press, seen, still, tab } from './the-book.ts';

/**
 * A hero of the table's own (ADR 0122): whoever the book does not know sits down as a fifth at a book
 * for four, with a face, a sheet on the phone, a figure in the fight; the master writes over the
 * sheet and lets the hero go.
 */
test.use(calm);

/** The page of a new hero, filled and pressed. */
async function sitDown(page: Page, name: string, trade: string, about = ''): Promise<void> {
  await tab(page, 'gather');
  await press(page, '[data-act="g-guest"]');
  await page.locator('[data-guest="name"]').fill(name);
  if (about) await page.locator('[data-guest="about"]').fill(about);
  await press(page, `[data-act="g-guest-class"][data-class="${trade}"]`);
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.hero-page h2')).toHaveText(name);
  await still(page);
}

test('a fifth sits down at a book for four, on every screen', async ({
  page,
  context,
  browser,
}) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  await expect(page.locator('.seat-count .word')).toHaveText(['3', '4']);
  await press(page, '[data-act="g-guest"]');
  // A face suggests a trade until the master names one.
  await seen(page, '[data-act="g-guest-face"]').nth(1).click();
  await expect(page.locator('.faces-to-wear [aria-pressed="true"]')).toHaveCount(1);
  await sitDown(page, 'Рыжая Соня', 'cleric', 'Сбежала с ярмарки.');
  await expect(page.locator('.leaf.l .facesl li')).toHaveCount(5);
  await tab(page, 'gather');
  await expect(page.locator('.seat-count .word')).toHaveText(['3', '4', '5']);
  await expect(page.locator('.seat-count [aria-pressed="true"]')).toHaveText('5');

  // The phone makes the sheet from the code, and says the player's words.
  const phone = await phoneAt(browser, await heroCode(page, 'Рыжая Соня'), calm.contextOptions);
  await expect(phone.locator('.p-name h1')).toHaveText('Рыжая Соня');
  await expect(phone.locator('.p-name')).toContainText('Жрец, 3 уровень');
  await expect(phone.locator('.p-head .arched img').first()).toHaveJSProperty('complete', true);
  await waitForLinkedPhone(phone);
  await phone.locator('.p-tabs [data-page="diary"]').click();
  await expect(phone.locator('[data-about]')).toHaveValue('Сбежала с ярмарки.');
  await phone.locator('[data-about]').fill('Сбежала с ярмарки. Боится тишины.');
  // A message lost on the way goes again by itself: see the last journey here.
  await expect(page.locator('.hero-page')).toContainText('Боится тишины', { timeout: 40_000 });

  // The master writes over the sheet: the phone follows by itself.
  await press(page, '.hero-page [data-act="g-guest"]');
  await press(page, '[data-act="g-guest-class"][data-class="fighter"]');
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.hero-page')).toContainText('Воин, 3 уровень');
  await expect(phone.locator('.p-name')).toContainText('Воин, 3 уровень', { timeout: 20_000 });

  // Five in the fight, each on a square of their own, and the board on the phone knows them all.
  const tv = await tvWindow(context);
  await tab(page, 'story');
  await fight(page);
  await expect(page.locator('.bk .tents li.side-party')).toHaveCount(5);
  await expect(page.locator('.bk .tents')).toContainText('Соня');
  await expect(tv.locator('.tv-words .tents li')).toHaveCount(await turns(page).count());
  await phone.locator('.p-tabs [data-page="field"]').click();
  await expect(phone.locator('.f-board .side-party img')).toHaveCount(5);
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('the code opens the sheet without the book, and the card on the table with it', async ({
  page,
  context,
  browser,
}) => {
  await openBook(page);
  await sitDown(page, 'Том Бочка', 'barbarian', 'Грузчик из порта.');
  const code = await heroCode(page, 'Том Бочка');
  const tv = await tvWindow(context);
  await tab(page, 'gather');
  await press(page, '[data-act="g-seats"]');
  const cards = tv.locator('.t-card svg.qr');
  await expect(cards).toHaveCount(5);
  const seat = (await cards.last().getAttribute('data-link')) ?? '';
  // Read from a sofa: far shorter than the sheet's own code.
  expect(seat.length).toBeLessThan(230);
  const bySeat = await phoneAt(browser, seat.slice(seat.indexOf('#')), calm.contextOptions);
  await expect(bySeat.locator('.p-name h1')).toHaveText('Том Бочка');
  await expect(bySeat.locator('.p-name')).toContainText('Варвар, 3 уровень');
  await bySeat.context().close();

  const phones = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await phones.route('**/packs/**', (route) => route.abort());
  const phone = await phones.newPage();
  await phone.goto(`/${code}`);
  await expect(phone.locator('.p-name h1')).toHaveText('Том Бочка');
  await expect(phone.locator('.p-name')).toContainText('Варвар, 3 уровень');
  await expect(phone.locator('.weapon').first()).toContainText('Боевой топор');
  await phone.locator('.p-tabs [data-page="diary"]').click();
  await expect(phone.locator('[data-about]')).toHaveValue('Грузчик из порта.');
  await phones.close();
});

test('an own hero takes a place, misses an evening, comes back and is let go', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  await press(page, '[data-act="g-guest"]');
  // Nobody sits down without a name.
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.toast').last()).toContainText('Как зовут героя?');
  await press(page, '[data-act="g-guest-name"]');
  await expect(page.locator('[data-guest="name"]')).not.toHaveValue('');
  await page.locator('[data-guest="name"]').fill('Нора');
  await press(page, '[data-act="g-guest-seat"][data-key="mika"]');
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.leaf.l .facesl li')).toHaveCount(4);
  await expect(page.locator('.leaf.l .facesl')).toContainText('Нора');
  await expect(page.locator('.leaf.l .facesl')).not.toContainText('Мика');

  await tab(page, 'gather');
  await press(page, '.who-list [data-key="own-1"]');
  await expect(page.locator('.gather')).toContainText('Пропускают вечер');
  await page.reload();
  await expect(page.locator('.gather')).toContainText('Нора');
  await press(page, '.gather [data-act="g-guest"][data-key="own-1"]');
  await press(page, '.leaf.r [data-act="party"]');
  await tab(page, 'heroes');
  await press(page, '.leaf.l [data-act="g-hero"][data-key="own-1"]');
  await press(page, '.hero-page [data-act="g-guest"]');
  await press(page, '[data-act="g-guest-off"]');
  await expect(page.locator('[data-act="g-guest-off"]')).toHaveText('Точно отпустить?');
  await press(page, '[data-act="g-guest-off"]');
  await expect(page.locator('.leaf.l .facesl')).not.toContainText('Нора');
  await tab(page, 'gather');
  await expect(page.locator('.seat-count .word')).toHaveText(['3', '4']);
  expect(errors).toEqual([]);
});

test('somebody comes in the middle of a fight: it goes on, and they join it', async ({ page }) => {
  const errors = await openBook(page);
  await tab(page, 'story');
  await fight(page);
  const before = await turns(page).count();
  await press(page, '[data-act="fight-next"]');
  const acting = await page.locator('.leaf.l h2').first().innerText();
  await tab(page, 'gather');
  await press(page, '[data-act="g-guest"]');
  await page.locator('[data-guest="name"]').fill('Нора');
  await press(page, '[data-act="g-guest-keep"]');
  // The book opens at the fight, at the turn it was at.
  await expect(turns(page)).toHaveCount(before);
  await expect(page.locator('.leaf.l h2').first()).toHaveText(acting);
  await press(page, '[data-act="fight-join-open"]');
  await seen(page, '[data-act="fight-join"][data-kind="hero"]').first().click();
  await expect(turns(page)).toHaveCount(before + 1);
  await expect(page.locator('.bk .tents')).toContainText('Нора');
  expect(errors).toEqual([]);
});

test('a hero no book knows has a path of their own and a word for everyone', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await tab(page, 'gather');
  await press(page, '[data-act="g-guest"]');
  await page.locator('[data-guest="name"]').fill('Рыжая Соня');
  await press(page, '[data-act="g-guest-tale"][data-tale="home"]');
  await press(page, '[data-act="g-guest-keep"]');
  await expect(page.locator('.hero-page h2')).toHaveText('Рыжая Соня');
  await still(page);

  // The phone has the path even where the book's file cannot be reached.
  const code = await heroCode(page, 'Рыжая Соня');
  const phones = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await phones.route('**/packs/**', (route) => route.abort());
  const phone = await phones.newPage();
  await phone.goto(`/${code}`);
  await waitForLinkedPhone(phone);
  await phone.locator('.p-tabs [data-page="diary"]').click();
  const path = phone.locator('[data-growth="path"]');
  await expect(path.getByRole('heading', { name: 'Дым над крышей' })).toBeVisible();
  await path.getByRole('button', { name: 'Записать поступок' }).first().click();
  await phone.locator('.growth-sheet textarea').fill('Побелила печь в пустом доме.');
  await phone.locator('.growth-sheet .is-primary').click();
  await path.getByRole('button', { name: 'Выбрать путь' }).click();
  await expect(path.getByRole('heading', { name: 'Ключ под камнем' })).toBeVisible();

  // The master reads the same, and what kind of scene to look for: the book has none to name.
  await press(page, '.hero-page [data-act="growth"]');
  await expect(page.locator('.leaf.l')).toContainText('Побелила печь', { timeout: 20_000 });
  const mine = page.locator('.leaf.r');
  await expect(mine).toContainText('Книга этого героя не знает');
  await expect(mine.locator('.growth-pact')).toHaveCount(4);

  // The story is begun: another one is not offered any more.
  await tab(page, 'heroes');
  await press(page, '.hero-page [data-act="g-guest"]');
  await expect(page.locator('.leaf.r')).toContainText('Путь уже начат');
  await expect(page.locator('[data-act="g-guest-tale"]')).toHaveCount(0);
  expect(errors).toEqual([]);
  await phones.close();
});

test('the words of a player that fell between two drawings of the book come all the same', async ({
  page,
  browser,
}) => {
  await openBook(page);
  await sitDown(page, 'Рыжая Соня', 'cleric', 'Сбежала с ярмарки.');
  const phone = await phoneAt(browser, await heroCode(page, 'Рыжая Соня'), calm.contextOptions);
  await waitForLinkedPhone(phone);
  await phone.locator('.p-tabs [data-page="diary"]').click();
  await expect(phone.locator('[data-about]')).toHaveValue('Сбежала с ярмарки.');

  // The relay counted the line the book was just closing: one heard, and nobody did. Then the line
  // stalled under the second word (the hosted run of 2026-12-28): the phone does not wait for the
  // link's next beat. Taken in the page itself: on the hosted iPad run a route did not find these
  // words in the request.
  await phone.evaluate(() => {
    const real = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const body = typeof init?.body === 'string' ? init.body : '';
      const { lost } = document.body.dataset;
      if (lost === 'twice' || !body.includes('Боится тишины') || !body.includes('"at"'))
        return real(input, init);
      document.body.dataset['lost'] = lost ? 'twice' : 'once';
      return lost
        ? Promise.reject(new DOMException('The line stalled', 'TimeoutError'))
        : Promise.resolve(Response.json({ heard: 1 }));
    };
  });
  await phone.locator('[data-about]').fill('Сбежала с ярмарки. Боится тишины.');
  await expect(page.locator('.hero-page')).toContainText('Боится тишины', { timeout: 25_000 });
  await expect(phone.locator('body')).toHaveAttribute('data-lost', 'twice');
  await phone.context().close();
});
