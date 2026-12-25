import { expect, test, type Browser, type Page } from '@playwright/test';

import { calm } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { heroCode, openBook, press, still, tab } from './the-book.ts';

/**
 * A hero painted and written for one player (ADR 0126): the master opens the studio by a code and invites, the
 * player makes the hero on the phone, the master takes them in, and the hero sits at the table with a
 * portrait, a story and two paths of their own. The studio's providers are stand-ins (`studio-server.ts`).
 */
test.use(calm);
const CODE = 'test-cqde-2222';

async function openStudio(page: Page): Promise<void> {
  await tab(page, 'heroes');
  await press(page, '[data-act="g-tab"][data-tab="made"]');
  await page.locator('[data-made="code"]').fill(CODE);
  await press(page, '[data-act="g-made-enter"]');
  await expect(page.locator('[data-act="g-made-invite"]')).toBeEnabled();
}

/** The address in the invitation that lies open. */
async function invited(page: Page): Promise<string> {
  await press(page, '[data-act="g-made-invite"]');
  const code = page.locator('.leaf.r .handover svg.qr');
  await expect(code).toBeVisible();
  const link = (await code.getAttribute('data-link')) ?? '';
  return link.slice(link.indexOf('#'));
}

async function phoneFor(browser: Browser, address: string): Promise<Page> {
  const device = await browser.newContext({
    viewport: { width: 390, height: 844 },
    ...calm.contextOptions,
  });
  const phone = await device.newPage();
  await phone.goto(`/${address}`);
  await expect(phone.locator('.maker')).toBeVisible();
  return phone;
}

/** Everything a player does until the hero lies in the master's hands. */
async function makeHero(phone: Page, name: string, spoken: 'f' | 'm' = 'f'): Promise<void> {
  await phone.locator('[data-who="name"]').fill(name);
  // Nobody guesses for the player: the way on opens with «она» or «он».
  await expect(phone.locator('.seal[data-act="m-page"]')).toBeDisabled();
  await phone.locator(`[data-act="m-gender"][data-to="${spoken}"]`).click();
  await phone.locator('[data-act="m-class"][data-to="wizard"]').click();
  await phone.locator('.seal[data-act="m-page"]').click();
  await phone.locator('[data-who="look"]').fill('Рыжая коса, большие очки, синее пальто.');
  await phone.locator('[data-act="m-paint"]').click();
  await expect(phone.locator('.maker-shrine img').first()).toHaveJSProperty('complete', true);
  await phone.locator('.seal[data-act="m-page"][data-to="story"]').click();
  await phone.locator('[data-who="idea"]').fill('Её карта показывает не туда.');
  await phone.locator('[data-act="m-tell"]').click();
  await expect(phone.locator('[data-words="story"]')).toHaveValue(/карт/);
  await phone.locator('.seal[data-act="m-page"][data-to="hand"]').click();
  await phone.locator('[data-act="m-offer"]').click();
  await expect(phone.locator('.maker-note')).toContainText('Герой у мастера');
}

test('a player makes a hero, the master takes them in, and they sit at the table', async ({
  page,
  browser,
}) => {
  const errors = await openBook(page);
  await openStudio(page);
  const phone = await phoneFor(browser, await invited(page));
  await makeHero(phone, 'Нюта Карта');

  // The book says so by itself, and the hero lies open with the story.
  await expect(page.locator('.leaf.r')).toContainText('Игрок отдал вам героя', { timeout: 15_000 });
  await expect(page.locator('.leaf.r .made-story')).toContainText('стрелка');
  await press(page, '[data-act="g-made-take"]');
  await expect(page.locator('.leaf.r')).toContainText('Связь с книгой', { timeout: 15_000 });
  await expect(page.locator('.leaf.r .made-path')).toHaveCount(2);
  // What only the master reads is never told to the phone.
  await expect(phone.locator('.maker')).toContainText('Мастер принял героя', { timeout: 15_000 });
  await expect(phone.locator('.maker')).not.toContainText('подоконнике');

  await press(page, '[data-act="g-made-sit"]');
  await expect(page.locator('.hero-page h2')).toHaveText('Нюта Карта');
  await expect(page.locator('.hero-page')).toContainText('В первой сцене');
  await expect(page.locator('.hero-page .arched img').first()).toHaveAttribute('src', /studio\/v1/);

  // The phone goes on to the sheet by itself, with the story and the hero's own path.
  await expect(phone.locator('.p-name h1')).toHaveText('Нюта Карта', { timeout: 20_000 });
  await waitForLinkedPhone(phone);
  await expect(phone.locator('.p-seat')).toHaveText('за столом', { timeout: 15_000 });
  await phone.locator('.p-tabs [data-page="diary"]').click();
  await phone.locator('.made-story summary').click();
  await expect(phone.locator('.made-story')).toContainText('стрелка');
  await expect(phone.locator('.sheet')).toContainText('Идущая по чужой карте');
  await expect(phone.locator('.player')).not.toContainText('Связь с книгой');

  // The path is the book's own kind: the master finds its scenes on the hero's path page.
  await press(page, '.hero-page [data-act="growth"][data-g="open"]');
  await expect(page.locator('.leaf.r')).toContainText('Предложите ей отдать карту спорщику');
  expect(errors).toEqual([]);
  await phone.context().close();
});

test('the master hands a hero back with a word, and lets an invitation go', async ({
  page,
  browser,
}, info) => {
  // The other browser's run may stand in the same list at the same moment.
  const name = `Пётр ${info.project.name}`;
  await openBook(page);
  await openStudio(page);
  const phone = await phoneFor(browser, await invited(page));
  await makeHero(phone, name, 'm');
  await expect(page.locator('[data-act="g-made-take"]')).toBeVisible({ timeout: 15_000 });
  await page.locator('[data-made="word"]').fill('У нас уже есть волшебник, выбери другое.');
  await press(page, '[data-act="g-made-back"]');
  await expect(phone.locator('.maker-word')).toContainText('уже есть волшебник', {
    timeout: 15_000,
  });
  // Mended words go along; the portrait and the story are still there.
  await phone.locator('.p-tabs [data-to="who"]').click();
  await phone.locator('[data-act="m-class"][data-to="fighter"]').click();
  await phone.locator('.p-tabs [data-to="hand"]').click();
  await phone.locator('[data-act="m-offer"]').click();
  await expect(page.locator('.leaf.r')).toContainText('Воин', { timeout: 15_000 });

  await press(page, '[data-act="g-made-drop"]');
  await expect(page.locator('[data-act="g-made-drop"]')).toContainText('Точно убрать?');
  await press(page, '[data-act="g-made-drop"]');
  await expect(page.locator('.leaf.l')).not.toContainText(name);
  await expect(phone.locator('.maker-note.is-bad')).toContainText('приглашения больше нет', {
    timeout: 15_000,
  });
  await phone.context().close();
});

test('what the painter will not paint is said in plain words, and a reload loses nothing', async ({
  page,
  browser,
}) => {
  await openBook(page);
  await openStudio(page);
  const phone = await phoneFor(browser, await invited(page));
  await phone.locator('[data-who="name"]').fill('Кто-то');
  await phone.locator('[data-act="m-gender"][data-to="m"]').click();
  await phone.locator('.p-tabs [data-to="portrait"]').click();
  await expect(phone.locator('[data-act="m-paint"]')).toBeDisabled();
  await phone.locator('[data-who="look"]').fill('такое, что нельзя рисовать');
  await phone.locator('[data-act="m-paint"]').click();
  await expect(phone.locator('.maker-note')).toContainText('Опишите внешность иначе');
  await phone.reload();
  await expect(phone.locator('[data-who="look"]')).toHaveValue('такое, что нельзя рисовать');
  await phone.locator('.p-tabs [data-to="who"]').click();
  await expect(phone.locator('[data-who="name"]')).toHaveValue('Кто-то');
  await phone.context().close();
});

test('the hero keeps face, figure and path without a network', async ({ page, browser }) => {
  await openBook(page);
  await openStudio(page);
  const phone = await phoneFor(browser, await invited(page));
  await makeHero(phone, 'Ида Лоцман');
  await expect(page.locator('[data-act="g-made-take"]')).toBeVisible({ timeout: 15_000 });
  await press(page, '[data-act="g-made-take"]');
  await expect(page.locator('.leaf.r .made-path')).toHaveCount(2, { timeout: 15_000 });
  await expect(page.locator('.made-mini img')).toBeVisible();
  await press(page, '[data-act="g-made-sit"]');
  await expect(page.locator('.hero-page h2')).toHaveText('Ида Лоцман');
  // What the evening needs is put away by itself: the face, its small one, the figure.
  const kept = () =>
    page.evaluate(async () => {
      const keys = await (await caches.open('ltw-own-faces')).keys();
      return keys.filter((x) => x.url.includes('/studio/v1/pictures/')).length;
    });
  await expect.poll(kept, { timeout: 15_000 }).toBe(3);
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), {
      timeout: 20_000,
    })
    .toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await still(page);
  await tab(page, 'heroes');
  await press(page, '.leaf.l [data-act="g-hero"]:has-text("Ида Лоцман")');
  await expect(page.locator('.hero-page')).toContainText('Связь с книгой');
  const portrait = page.locator('.hero-page .arched img').first();
  await expect
    .poll(() => portrait.evaluate((x: HTMLImageElement) => x.complete && x.naturalWidth > 0))
    .toBe(true);
  expect(await heroCode(page, 'Ида Лоцман')).toMatch(/^#hero-/);
  await phone.context().close();
});

test('an answer lost on the way seats nobody twice, and late answers take no word from the player', async ({
  page,
  browser,
}) => {
  await openBook(page);
  await openStudio(page);
  const phone = await phoneFor(browser, await invited(page));
  await makeHero(phone, 'Юна Парус');
  await expect(page.locator('[data-act="g-made-take"]')).toBeVisible({ timeout: 15_000 });
  // Handed back with a word: the player mends the story while the last page's words are still on their way.
  await page.locator('[data-made="word"]').fill('Допиши про лодку.');
  await press(page, '[data-act="g-made-back"]');
  await expect(phone.locator('.maker-word')).toBeVisible({ timeout: 15_000 });
  await phone.route('**/studio/v1/heroes/*', async (route) => {
    if (route.request().method() === 'PUT') await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  await phone.locator('.p-tabs [data-to="story"]').click();
  await phone.locator('[data-words="about"]').fill('Рыжая, в синем пальто. Чинит лодки.');
  await phone.locator('.p-tabs [data-to="who"]').click();
  await phone.locator('.p-tabs [data-to="story"]').click();
  await phone.locator('[data-words="about"]').fill('Рыжая, в синем пальто. Чинит лодки и поёт.');
  await phone.waitForTimeout(4000);
  await expect(phone.locator('[data-words="about"]')).toHaveValue(/и поёт/);
  await phone.unroute('**/studio/v1/heroes/*');
  await phone.locator('.p-tabs [data-to="hand"]').click();
  await phone.locator('[data-act="m-offer"]').click();
  await expect(page.locator('.leaf.r')).toContainText('и поёт', { timeout: 15_000 });
  await press(page, '[data-act="g-made-take"]');
  await expect(page.locator('.leaf.r .made-path')).toHaveCount(2, { timeout: 15_000 });

  // The studio hears that the hero sits, and its answer is lost.
  await page.route('**/studio/v1/heroes/*/seat', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await press(page, '[data-act="g-made-sit"]');
  await expect(page.locator('.hero-page h2')).toHaveText('Юна Парус');
  await expect(page.locator('.leaf.l .facesl li')).toHaveCount(5);
  await expect(phone.locator('.p-name h1')).toHaveText('Юна Парус', { timeout: 20_000 });
  await waitForLinkedPhone(phone);
  await page.reload();
  await still(page);
  await tab(page, 'heroes');
  await expect(page.locator('.leaf.l .facesl li')).toHaveCount(5);
  await phone.context().close();
});
