import { expect, test, type Page } from '@playwright/test';

import { onDemandBook, waitForOfflineWorker } from './offline-book.ts';

/**
 * Offline Stage 1440: the evening holds when something is missing. A book the device did not keep
 * says why it will not open without a network instead of waiting for ever, and the shelf marks it;
 * a book the DM opens with a network is kept for the next time; the DM keeps the hit points of a
 * hero with no phone, from fight to fight; on a narrow screen a figure's slip comes into view and
 * the sheet stays where the DM is.
 */

async function withFarBook(page: Page): Promise<void> {
  await page.route('**/packs/index.json', async (route) => {
    const answer = await route.fetch();
    const [first] = (await answer.json()) as Record<string, unknown>[];
    await route.fulfill({ json: [first, { ...first, id: 'far-book', title: 'Дальняя книга' }] });
  });
}

async function startFight(page: Page): Promise<void> {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
}

async function type(page: Page, number: string): Promise<void> {
  for (const key of number) await page.locator(`.keypad [data-key="${key}"]`).click();
  await page.locator('.keypad [data-key="ok"]').click();
}

test.describe('without a network', () => {
  // The page's own requests, not a worker's cache: a book that was never kept.
  test.use({ serviceWorkers: 'block' });

  test('a book the device did not keep says why it will not open', async ({ page, context }) => {
    await withFarBook(page);
    await page.goto('/');
    await expect(page.locator('.shelf-book')).toHaveCount(2);
    await context.setOffline(true);
    await page.evaluate(() => {
      location.hash = '#dm-far-book';
    });
    const said = page.getByRole('alert');
    await expect(said).toContainText('Книга не открылась.');
    await expect(said).toContainText('нет сети, а эта книга не сохранена');
    await expect(said).toContainText('Сохранить для игры без сети');
    // A player is told the way that needs no book.
    await page.evaluate(() => {
      location.hash = '#player-far-book';
    });
    await expect(said).toContainText('QR-код героя');
    await said.getByRole('link', { name: 'К полке' }).click();
    await expect(page.locator('.shelf-book')).toHaveCount(2);
  });

  test('the shelf marks the books that will not open', async ({ page, context }) => {
    await withFarBook(page);
    await page.goto('/');
    const far = page.locator('.shelf-book[data-book="far-book"]');
    await expect(far.getByRole('button', { name: 'Сохранить для игры без сети' })).toBeVisible();
    await context.setOffline(true);
    await expect(far.locator('.is-away')).toHaveText(
      'Без сети не откроется: книга не сохранена на этом устройстве',
    );
    await expect(page.locator('.shelf-book[data-book="lighthouse"] .is-kept')).toBeVisible();
    await context.setOffline(false);
    await expect(far.getByRole('button', { name: 'Сохранить для игры без сети' })).toBeVisible();
  });
});

test('an automatically kept book opens again without a network', async ({
  page,
  context,
  request,
}) => {
  const book = await onDemandBook(page, request);
  await page.goto('/');
  const tile = page.locator(`.shelf-book[data-book="${book.id}"]`);
  await expect(tile.locator('[data-keep]')).toBeVisible();
  await waitForOfflineWorker(page);
  await tile.getByRole('link', { name: 'Книга мастера' }).click();
  await expect(page.locator('.dm .spread')).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(async (id) => {
          const cache = await caches.open('ltw-table-books');
          return (await cache.match(`packs/${id}/.kept-version`))?.text();
        }, book.id),
      { timeout: 45_000 },
    )
    .toBe(book.version);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.dm .spread')).toBeVisible();
  await page.getByRole('link', { name: 'К выбору книги' }).click();
  await expect(tile.locator('.is-kept')).toBeVisible();
});

test('the DM keeps the hit points of a hero with no phone, from fight to fight', async ({
  page,
}) => {
  await startFight(page);
  await page.locator('.faces li.side-party .face').first().click();
  const name = await page.locator('.slip .slip-head h3').innerText();
  const hp = page.locator('.slip .slip-hp');
  // No phone ever spoke for the hero: the book keeps the hit points from the fight's start
  // (playtest 2026-12-09, finding 10), with no press per hero.
  await expect(hp).toContainText('ведёт мастер');
  const [now, max] = (await hp.locator('b').innerText()).split('/').map(Number);
  expect(now).toBe(max);
  await page.getByRole('button', { name: 'Урон', exact: true }).click();
  await type(page, '7');
  await expect(hp.locator('b')).toHaveText(`${String((max ?? 0) - 7)}/${String(max)}`);
  await expect(page.getByRole('button', { name: 'Вести хиты здесь' })).toHaveCount(0);

  // The next fight of the evening: the hero comes as it left.
  await page.locator('[data-act="fight-end-ask"]').click();
  await page.locator('[data-act="fight-end"]').click();
  await page.getByRole('button', { name: 'Закрыть итог' }).click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await page.locator(`.faces .face[aria-label^="${name},"]`).click();
  await expect(hp.locator('b')).toHaveText(`${String((max ?? 0) - 7)}/${String(max)}`);
  await expect(hp).toContainText('ведёт мастер');
});

test.describe('a narrow screen', () => {
  test.use({ viewport: { width: 766, height: 799 } });

  test('a figure’s slip comes into view and the sheet stays where the DM is', async ({ page }) => {
    await startFight(page);
    const sheet = page.locator('.fsheet');
    const head = page.locator('.fsheet .slip .slip-head');
    await expect(head).not.toBeInViewport();
    await page.locator('.faces li.side-hostile .face').first().click();
    await expect(head).toBeInViewport();
    // A press in the slip: the sheet does not jump back to the map.
    await page.locator('[data-act="fight-conditions"]').click();
    await expect(page.locator('.slip h3')).toHaveText('Состояние');
    await expect(page.locator('.slip h3')).toBeInViewport();
    expect(await sheet.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    // The next turn: back to the faces and the map.
    await page.locator('[data-act="fight-next"]').click();
    await expect.poll(() => sheet.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(page.locator('.faces')).toBeInViewport();
  });
});
