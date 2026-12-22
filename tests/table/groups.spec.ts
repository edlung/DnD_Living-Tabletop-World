import { expect, test, type Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1600 (ADR 0098): one book led for several groups of players on one device. The
 * shelf begins the book for a new group from its first page; each group keeps its own table — the
 * journal, the open page, the room on the relay and the codes for the phones — and the shelf opens
 * the group the DM's book was last opened for.
 */
const tileOf = (page: Page) => page.locator('.shelf-book[data-book="lighthouse"]');
const windowOf = (page: Page) => page.getByRole('dialog', { name: /Группы игроков/ });

async function begin(page: Page, name: string): Promise<void> {
  await tileOf(page)
    .getByRole('button', { name: /^(Группы игроков|Группа:)/ })
    .click();
  const groups = windowOf(page);
  await groups.getByLabel('Новая группа — книга с первой страницы').fill(name);
  await groups.getByRole('button', { name: 'Начать для новой группы' }).click();
  await expect(groups.locator('.groups-note')).toContainText(
    `Группа «${name}» начата с первой страницы`,
  );
}

test('a book begins anew for a second group, and each group keeps its own table', async ({
  page,
  browser,
}) => {
  // The first group plays an evening.
  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.book-group')).toHaveCount(0);
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await expect(page.locator('.toast').last()).toContainText('Вечер начат');

  await page.goto('/#start');
  const tile = tileOf(page);
  await tile.getByRole('button', { name: 'Группы игроков' }).click();
  const groups = windowOf(page);
  const rows = groups.locator('.groups-list li');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Первая группа');
  await expect(rows.first()).toContainText(/1 вечер, последний \d+ /);
  // A book's last group cannot be taken off.
  await expect(groups.getByRole('button', { name: 'Убрать' })).toHaveCount(0);
  await groups.getByRole('button', { name: 'Закрыть' }).click();
  await expect(groups).toBeHidden();

  await begin(page, 'Четверг');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText('Четверг');
  await expect(rows.nth(1)).toContainText('её открывают кнопки на полке · ещё не играли');
  await groups.getByRole('button', { name: 'Закрыть' }).click();
  await expect(tile.getByRole('button', { name: 'Группа: Четверг' })).toBeVisible();
  await expect(tile.getByRole('link', { name: 'Телевизор' })).toHaveAttribute(
    'href',
    '#tv-lighthouse.1',
  );
  await expect(tile.getByRole('link', { name: 'Экран игрока' })).toHaveAttribute(
    'href',
    '#player-lighthouse.1',
  );

  // The new group's book: the first page, no evening, its name on the title page.
  await tile.getByRole('link', { name: 'Книга мастера' }).click();
  await expect(page).toHaveURL(/#dm-lighthouse\.1$/);
  await expect(page.locator('.book-group')).toHaveText('Группа игроков: Четверг');
  await expect(page).toHaveTitle(/Четверг/);
  await page.locator('.bookmark[data-part="story"]').click();
  await expect(page.locator('.pace.is-idle')).toContainText('Вечер не начат');
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await expect(page.getByRole('dialog', { name: 'Журнал вечеров' })).toContainText('Журнал пуст');
  await page.keyboard.press('Escape');

  // Its codes carry the group and its own room; a phone that opens one reaches this group's book.
  await page.locator('.bookmark[data-part="heroes"]').click();
  const hero = page.locator('.hero-page').first();
  const link = (await hero.locator('svg.qr').getAttribute('data-link')) ?? '';
  expect(link).toMatch(/#hero-[A-Za-z0-9_-]+\.\.\.1~[A-Za-z0-9_-]{22}$/);
  const rooms = await page.evaluate(() => [
    localStorage.getItem('ltw-table:room:lighthouse'),
    localStorage.getItem('ltw-table:room:lighthouse.1'),
  ]);
  expect(rooms[0]).toBeTruthy();
  expect(rooms[1]).toBeTruthy();
  expect(rooms[1]).not.toBe(rooms[0]);
  expect(link.endsWith(`~${JSON.parse(rooms[1] ?? '""') as string}`)).toBe(true);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);
  await expect(hero.locator('.hero-seat')).toHaveText('Телефон игрока на связи', {
    timeout: 10_000,
  });
  expect(
    await phone.evaluate(() =>
      Object.keys(localStorage).some((key) => key.includes(':lighthouse.1')),
    ),
  ).toBe(true);
  await context.close();

  // Back on the shelf the first group opens where it was: its evening still goes on.
  await page.goto('/#start');
  await tile.getByRole('button', { name: 'Группа: Четверг' }).click();
  await rows.first().getByRole('link', { name: 'Открыть книгу' }).click();
  await expect(page).toHaveURL(/#dm-lighthouse$/);
  await expect(page).toHaveTitle(/Первая группа/);
  await expect(page.locator('.dm-campaign')).toContainText('· Первая группа');
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Журнал вечеров' }).locator('.journal-now'),
  ).toContainText('Вечер идёт');
  await page.goto('/#start');
  await expect(tile.getByRole('button', { name: 'Группа: Первая группа' })).toBeVisible();
  await expect(tile.getByRole('link', { name: 'Книга мастера' })).toHaveAttribute(
    'href',
    '#dm-lighthouse',
  );
});

test('a group is named, and taken off the device only after a second press', async ({ page }) => {
  await page.goto('/#start');
  await begin(page, 'Суббота');
  const groups = windowOf(page);
  const rows = groups.locator('.groups-list li');

  await rows.first().getByRole('button', { name: 'Назвать' }).click();
  const field = rows.first().getByLabel('Название группы');
  await expect(field).toBeFocused();
  await field.fill('Дети');
  await rows.first().getByRole('button', { name: 'Сохранить' }).click();
  await expect(rows.first().locator('.group-name b')).toHaveText('Дети');

  // The new group plays something, so there is a table to lose.
  await rows.nth(1).getByRole('link', { name: 'Открыть книгу' }).click();
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await expect(page.locator('.toast').last()).toContainText('Вечер начат');
  await page.locator('[data-act="next"]').click();
  const kept = () =>
    page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes(':lighthouse.1')));
  expect((await kept()).length).toBeGreaterThan(0);

  await page.goto('/#start');
  await tileOf(page).getByRole('button', { name: 'Группа: Суббота' }).click();
  const remove = rows.nth(1).getByRole('button', { name: 'Убрать' });
  await remove.click();
  await expect(rows.nth(1).locator('[data-group-remove]')).toHaveText(
    'Нажмите ещё раз — стол этой группы сотрётся',
  );
  await expect(rows).toHaveCount(2);
  await rows.nth(1).locator('[data-group-remove]').click();
  await expect(rows).toHaveCount(1);
  await expect(groups.locator('.groups-note')).toContainText(
    'Группа «Суббота» убрана с этого устройства. Стол, каким он был, остался среди копий на полке.',
  );
  expect(await kept()).toEqual([]);
  await groups.getByRole('button', { name: 'Закрыть' }).click();
  await expect(tileOf(page).getByRole('button', { name: 'Группы игроков' })).toBeVisible();
  await expect(tileOf(page).getByRole('link', { name: 'Книга мастера' })).toHaveAttribute(
    'href',
    '#dm-lighthouse',
  );
  await page.locator('.shelf-copies summary').click();
  await expect(page.locator('.shelf-copies li').first()).toContainText('перед удалением группы');
});

test('a group’s address opens its TV, its picker and its cards', async ({ page }) => {
  await page.goto('/#tv-lighthouse.2');
  await expect(page.locator('.tv .tv-stage > *')).toBeVisible();

  await page.goto('/#player-lighthouse.2');
  const finn = page.locator('.picker-hero[href="#player-lighthouse.2-finn"]');
  await expect(finn).toBeVisible();
  await finn.click();
  await expect(page.locator('.hero-name-plate h1')).toHaveText('Финн Меднолист');
  // A hit point off this group's Finn tells his card from the first group's below.
  const hp = page.locator('.player .hp-now');
  const whole = Number(await hp.textContent());
  await page.getByRole('button', { name: 'Минус хит' }).click();
  await expect(hp).toHaveText(String(whole - 1));

  // The card is this group's: the same hero of the book's first group is another entry, with its
  // own hit points. The whole Finn is the first group's card and not the second's, which stays on
  // the screen while the book opens: a hero is kept among «Мои герои» when its card opens, and
  // leaving for the shelf before that kept only one (2026-12-22, hosted CI on the iPad).
  await page.goto('/#player-lighthouse-finn');
  await expect(hp).toHaveText(String(whole));
  await page.goto('/#start');
  const mine = page.locator('.my-heroes .my-hero');
  await expect(mine).toHaveCount(2);
  await expect(mine.nth(1)).toHaveAttribute('href', '#player-lighthouse.2-finn');
  // Opening a TV or a card lists no group on the shelf: only the DM's book does.
  await expect(tileOf(page).getByRole('button', { name: 'Группы игроков' })).toBeVisible();
});
