import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

import { waitForOfflineWorker } from './offline-book.ts';
import { atLeast } from './the-book.ts';

/**
 * One door (docs/GRIMOIRE_PLAN.md, work order GRIMOIRE_4): the bookcase keeps the game, its groups
 * and the books for an evening without a network; the master's own dice; the leaf an evening ends on.
 */
const seen = (page: Page, selector: string) => page.locator(selector).filter({ visible: true });
const still = async (page: Page): Promise<void> => {
  await expect(page.locator('.turning')).toHaveCount(0);
};
const kept = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(`ltw-table:${name}`), key);

test('the drawer under the shelves: the game to a file and back, a copy, the device', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:margin:lighthouse:s', '"first"');
    localStorage.setItem('ltw-table:meta:changed', String(Date.now()));
  });
  await page.reload();
  await page.getByRole('link', { name: 'Ящик', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ящик стола' })).toBeVisible();
  await expect(page.locator('.drawer-state')).toContainText('ещё не сохраняли');

  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Сохранить в файл' }).click(),
  ]);
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('margin:lighthouse:s');
  await expect(page.locator('.drawer-state')).toContainText('уже в файле');

  // Another table since then: the file's takes its place only on the master's word.
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:margin:lighthouse:s', '"second"');
  });
  const back = { name: 'table.json', mimeType: 'application/json', buffer: Buffer.from(text) };
  await page.locator('input[data-x="load"]').setInputFiles(back);
  await expect(page.locator('.drawer-asks')).toContainText('В файле игра');
  expect(await kept(page, 'margin:lighthouse:s')).toBe('"second"');
  await page.getByRole('button', { name: 'Вернуть эту игру' }).click();
  await expect(page.locator('.drawer-parts')).toContainText('Игра вернулась');
  expect(await kept(page, 'margin:lighthouse:s')).toBe('"first"');

  // What was there before lies among the copies, and comes back by two presses.
  await page.getByText('Копии, которые книга делает сама').click();
  await page.getByRole('button', { name: 'Вернуть', exact: true }).first().click();
  await page.getByRole('button', { name: 'Точно вернуть?' }).click();
  await expect(page.locator('.drawer-parts')).toContainText('каким был тогда');
  expect(await kept(page, 'margin:lighthouse:s')).toBe('"second"');

  await page.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(page.locator('.is-check li')).toHaveCount(3, { timeout: 20_000 });
  await page.getByRole('link', { name: 'К полке' }).click();
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible();
});

test('the title page keeps the groups of a book apart', async ({ page }) => {
  await page.goto('/#start-lighthouse');
  await page.getByText('Начать для другой группы').click();
  await page.getByLabel('Как зовут новую группу').fill('Четверг');
  await page.keyboard.press('Enter');
  const groups = page.locator('.title-groups li');
  await expect(groups).toHaveCount(2);
  await expect(groups.filter({ hasText: 'Четверг' }).getByRole('button').first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // The whole page speaks of the chosen group: the book and the heroes open for it.
  await expect(page.locator('.who-sits a').first()).toHaveAttribute('href', /lighthouse\.1-/);
  await page.getByRole('button', { name: 'Вести вечер' }).click();
  await expect(page).toHaveURL(/#dm-lighthouse\.1$/);
  await expect(page.locator('.gather')).toBeVisible();
  await page.goBack();
  // Taken off only when it was asked twice.
  await page.getByRole('button', { name: 'Убрать', exact: true }).click();
  await expect(groups).toHaveCount(2);
  await page.getByRole('button', { name: 'Точно убрать её стол?' }).click();
  await expect(groups).toHaveCount(0);
});

test('the master’s dice: taken into the hand, thrown before everyone', async ({
  page,
  context,
}) => {
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Сначала почитать самому' }).click();
  await still(page);
  await seen(page, '[data-tool="dice"]').first().click();
  const tray = page.locator('.tray');
  await expect(tray.locator('.tray-formula')).toHaveText('к20');
  await tray.getByRole('button', { name: 'Взять к6' }).click();
  await tray.getByRole('button', { name: 'Взять к6' }).click();
  await tray.getByRole('button', { name: 'Больше' }).click();
  await expect(tray.locator('.tray-formula')).toHaveText('2к6 + 1');
  await tray.getByRole('button', { name: /Бросить на стол/ }).click();
  await expect(tv.locator('.tv-words .slip.num')).toBeVisible({ timeout: 20_000 });
  await tray.getByRole('button', { name: 'Последние броски' }).click();
  await expect(tray.locator('.tray-log li')).toHaveCount(1);
  await tray.getByRole('button', { name: 'Положить обратно' }).click();
  await expect(tray.locator('.tray-formula')).toHaveText('к20');
});

test('an evening ends on a leaf of the chronicle, and the next one begins after it', async ({
  page,
  context,
}) => {
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await still(page);
  const to = async (row: string) => {
    await seen(page, '[data-tab="contents"]').first().click();
    await still(page);
    await page.locator(`.tocs li${row} button`).click();
    await still(page);
  };
  await to(':nth-child(2)');
  // The scene is played, not only looked at: the chronicle goes by what was done.
  await seen(page, '[data-act="g-play"]').first().click();
  await still(page);
  await to(':last-child');
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Вечер первый окончен' })).toBeVisible();
  // The table sees the scenes it played in their own paintings, and who played.
  const leaf = tv.locator('.t-leaf');
  await expect(leaf).toBeVisible();
  await expect(leaf.locator('.t-leaf-scenes img').first()).toBeVisible();
  await expect(leaf.locator('.t-leaf-faces li')).toHaveCount(4);
  await expect(page.locator('.toasts')).toBeEmpty();

  await seen(page, '[data-tab="gather"]').first().click();
  await still(page);
  await page.getByRole('button', { name: 'Напомнить, что было' }).click();
  await expect(leaf).toContainText('В прошлый раз');
  // Read while everyone sits down: the evening has not begun by it.
  await expect(page.getByText('Вечер закончен', { exact: true }).first()).toBeVisible();
  await seen(page, '[data-act="g-begin"]').first().click();
  await still(page);
  await expect(page.locator('.leaf.l .run')).toContainText('Вечер второй');
  await expect(page.getByText('Вернуться к игре')).toHaveCount(0);
  await expect(tv.locator('.tv-words')).toContainText('Вечер второй');
});

test.describe('without a network', () => {
  test('the case, a kept book, its table and a hero open', async ({ page, context }) => {
    atLeast(120_000);
    await page.goto('/');
    await waitForOfflineWorker(page);
    await page.reload();
    // The starter book's dress came with the page: the worker answers for every picture of it.
    const whole = () =>
      page.evaluate(async () => {
        const list = (await (await fetch('grimoire/files.json')).json()) as Record<
          string,
          Record<string, string>
        >;
        const pictures = Object.keys(list['lighthouse'] ?? {});
        const kept = await Promise.all(pictures.map((path) => caches.match(path)));
        return pictures.length ? kept.filter((answer) => !answer).length : -1;
      });
    await expect.poll(whole, { timeout: 60_000 }).toBe(0);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible();
    for (const [address, sign] of [
      ['#start-lighthouse', '.title-leaf h1'],
      ['#dm-lighthouse', '.gather'],
      ['#tv-lighthouse', '.tv-words h1'],
      ['#player-lighthouse-finn', '.p-tabs'],
    ] as const) {
      await page.goto(`/${address}`);
      await page.reload();
      await expect(page.locator(sign).first()).toBeVisible({ timeout: 20_000 });
    }
    // Every picture of the page came from this device.
    await page.goto('/#dm-lighthouse');
    await page.reload();
    await expect(page.locator('.gather')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => [...document.images].filter((x) => x.complete && !x.naturalWidth).length,
        ),
      )
      .toBe(0);
  });
});
