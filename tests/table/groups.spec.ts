import { expect, test, type Page } from '@playwright/test';

import { begin, heroCode, openBook, phoneAt, press, seen, tab } from './the-book.ts';

/**
 * One book led for several groups of players on one device (ADR 0098). The title page begins the
 * book for a new group from its first page; each group keeps its own table — the chronicle, the open
 * page, the room on the relay and the codes for the phones — and the shelf opens the group the
 * master's book was last opened for.
 */
const rows = (page: Page) => page.locator('.title-groups li');
const row = (page: Page, name: string) => rows(page).filter({ hasText: name });

const titlePage = async (page: Page): Promise<void> => {
  await page.goto('/#start-lighthouse');
  await expect(page.locator('.title-leaf h1')).toBeVisible();
};

async function newGroup(page: Page, name: string): Promise<void> {
  const fold = page.locator('details[data-k="group-new"]');
  await fold.locator('summary').click();
  await fold.getByLabel('Как зовут новую группу').fill(name);
  await fold.locator('[data-act="group-add"]').click();
  await expect(row(page, name).locator('[data-act="group"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
}

/** What this device keeps of the book's second group. */
const keptOfSecond = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes(':lighthouse.1')));

test('a book begins anew for a second group, and each group keeps its own table', async ({
  page,
  browser,
  context,
}) => {
  // The first group plays an evening.
  const errors = await openBook(page);
  await begin(page);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');

  // One group is no choice: nothing to pick, and it cannot be taken off.
  await titlePage(page);
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('[data-act="group-off"]')).toHaveCount(0);
  await newGroup(page, 'Четверг');
  await expect(rows(page)).toHaveCount(2);
  await expect(row(page, 'Первая группа')).toContainText(/1 вечер, последний \d+ /);
  await expect(row(page, 'Четверг')).toContainText('ещё не играли');
  // The page speaks of the chosen group: a hero's sheet, the table, the book open for it.
  await expect(page.locator('.who-sits a').first()).toHaveAttribute(
    'href',
    /^#player-lighthouse\.1-/,
  );
  const [tv] = await Promise.all([
    context.waitForEvent('page'),
    page.locator('.ways [data-act="tv"]').click(),
  ]);
  await expect(tv).toHaveURL(/#tv-lighthouse\.1$/);
  await tv.close();

  // The new group's book: the first page, no evening, its name at the page's head.
  await page.locator('.ways [data-act="dm"]').click();
  await expect(page).toHaveURL(/#dm-lighthouse\.1$/);
  await expect(page.locator('.leaf.l .run')).toContainText('Четверг');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await tab(page, 'journal');
  await expect(page.locator('.leaf.l .annals')).toHaveCount(0);
  await expect(page.locator('.leaf.l')).toContainText('Пока чисто');

  // Its codes carry the group and its own room; a phone that opens one reaches this group's book.
  const code = await heroCode(page);
  expect(code).toMatch(/^#hero-[A-Za-z0-9_-]+\.\.\.1~[A-Za-z0-9_-]{22}$/);
  const [first, second] = await page.evaluate(() =>
    ['lighthouse', 'lighthouse.1'].map((id) => {
      const kept = localStorage.getItem(`ltw-table:room:${id}`);
      return kept === null ? null : (JSON.parse(kept) as string);
    }),
  );
  expect(first).toBeTruthy();
  expect(second).toBeTruthy();
  expect(second).not.toBe(first);
  expect(code.endsWith(`~${second ?? ''}`)).toBe(true);
  const phone = await phoneAt(browser, code);
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'ok', { timeout: 30_000 });
  await expect(page.locator('.leaf.r .hero-seat')).toHaveText('Телефон игрока на связи', {
    timeout: 10_000,
  });
  expect((await keptOfSecond(phone)).length).toBeGreaterThan(0);
  await phone.context().close();

  // Back on the title page the first group opens where it was: its evening still goes on.
  await titlePage(page);
  await row(page, 'Первая группа').locator('[data-act="group"]').click();
  await page.locator('.ways [data-act="dm"]').click();
  await expect(page).toHaveURL(/#dm-lighthouse$/);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');
  await tab(page, 'heroes');
  await expect(page.locator('.leaf.l .run')).toContainText('Первая группа');
  // The case lays out the group the book was last opened for.
  await page.goto('/#start');
  await expect(page.locator('.lying-book')).toHaveAttribute('href', '#dm-lighthouse');
  expect(errors).toEqual([]);
});

test('a group is named, and taken off the device only after a second press', async ({ page }) => {
  await titlePage(page);
  await newGroup(page, 'Суббота');
  await row(page, 'Первая группа').locator('[data-act="group"]').click();
  await page.locator('[data-act="group-name"]').click();
  const field = page.getByLabel('Как зовут эту группу');
  await expect(field).toBeFocused();
  await field.fill('Дети');
  await page.locator('[data-act="group-named"]').click();
  await expect(row(page, 'Дети')).toHaveCount(1);
  await expect(row(page, 'Первая группа')).toHaveCount(0);

  // The new group plays something, so there is a table to lose.
  await row(page, 'Суббота').locator('[data-act="group"]').click();
  await page.locator('.ways [data-act="dm"]').click();
  await expect(page).toHaveURL(/#dm-lighthouse\.1$/);
  await begin(page);
  await press(page, '.onward');
  expect((await keptOfSecond(page)).length).toBeGreaterThan(0);

  await titlePage(page);
  const remove = page.locator('[data-act="group-off"]');
  await remove.click();
  await expect(remove).toHaveText('Точно убрать её стол?');
  await expect(rows(page)).toHaveCount(2);
  await remove.click();
  await expect(rows(page)).toHaveCount(0);
  expect(await keptOfSecond(page)).toEqual([]);
  await expect(page.locator('.who-sits a').first()).toHaveAttribute('href', /^#player-lighthouse-/);
  // The table as it was lies among the device's copies.
  await page.goto('/#start-drawer');
  const copies = page.locator('details[data-k="copies"]');
  await copies.locator('summary').click();
  await expect(copies.locator('li').first()).toContainText('перед тем, как убрать группу');
});

test('a group’s address opens its table, its choice of heroes and its sheets', async ({ page }) => {
  await page.goto('/#tv-lighthouse.2');
  await expect(page.locator('.tv-words h1')).toBeVisible();

  await page.goto('/#player-lighthouse.2');
  await page.locator('.player.choose a[href="#player-lighthouse.2-finn"]').click();
  await expect(page.locator('.p-head h1')).toHaveText('Финн Меднолист');
  // A hit point off this group's Finn tells his sheet from the first group's below.
  const hp = page.locator('.player .hp-now');
  const whole = Number(await hp.innerText());
  await page.locator('.vial.hp-open').click();
  await page.keyboard.type('1');
  await page.locator('[data-p="hp-apply"][data-kind="damage"]').click();
  await expect(hp).toHaveText(String(whole - 1));

  // The sheet is this group's: the same hero of the book's first group is another one, whole. It is
  // on the screen before the case is opened: a hero is listed there when its sheet opens.
  await page.goto('/#player-lighthouse-finn');
  await expect(hp).toHaveText(String(whole));
  await page.goto('/#start');
  await expect(page.locator('.lying.is-mine .lying-book')).toHaveAttribute(
    'href',
    '#player-lighthouse-finn',
  );
  const others = page.locator('.mine-more');
  await others.locator('summary').click();
  await expect(others.locator('li')).toHaveCount(1);
  await expect(others.locator('li a')).toHaveAttribute('href', '#player-lighthouse.2-finn');
  // Two sheets of one hero are told apart by their groups.
  await expect(others.locator('li')).toContainText('Группа 3');
  await others.locator('li a').click();
  await expect(hp).toHaveText(String(whole - 1));

  // Opening a table or a sheet lists no group: only the master's book does.
  await titlePage(page);
  await expect(seen(page, '.title-groups li')).toHaveCount(0);
});

test('the window of a group’s book carries the group’s name', async ({ page }) => {
  await titlePage(page);
  await newGroup(page, 'Четверг');
  await page.locator('.ways [data-act="dm"]').click();
  await expect(page.locator('.bk')).toBeVisible();
  await expect(page).toHaveTitle(/Четверг/);
});

test('a group taken off says where its table remains', async ({ page }) => {
  await titlePage(page);
  await newGroup(page, 'Суббота');
  const remove = page.locator('[data-act="group-off"]');
  await remove.click();
  await remove.click();
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('.title-groups [role="status"]')).toContainText(/копи/);
});
