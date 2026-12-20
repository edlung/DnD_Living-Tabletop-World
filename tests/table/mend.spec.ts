import { expect, test, type Page } from '@playwright/test';

import { importedBook, importedId } from './imported-book.ts';

/**
 * Offline Stage 1460: the DM's mistakes are his to take back. In a fight «Отменить» undoes the last
 * step (a damage, a turn, a figure taken out), an initiative rolled with real dice is typed over
 * the book's, a hero taken out joins again and an ending pressed too early is taken back. On the
 * shelf a book is removed and a state file loaded only after the DM says so.
 */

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

test('«Отменить» takes back a damage, a turn and a figure taken out', async ({ page }) => {
  await startFight(page);
  const undo = page.getByRole('button', { name: 'Отменить последнее действие' });
  await expect(undo).toBeDisabled();
  const turn = page.locator('.faces li.is-turn .face');
  const first = await turn.getAttribute('data-id');

  await page.locator('.faces li.side-hostile .face').first().click();
  const hp = page.locator('.slip .slip-hp b');
  const full = await hp.innerText();
  await page.getByRole('button', { name: 'Урон', exact: true }).click();
  await type(page, '4');
  await expect(hp).not.toHaveText(full);
  await undo.click();
  await expect(page.locator('.slip-notice')).toContainText('Отменено:');
  await page.locator('.faces li.side-hostile .face').first().click();
  await expect(hp).toHaveText(full);
  await expect(undo).toBeDisabled();

  await page.locator('[data-act="fight-next"]').click();
  await expect(turn).not.toHaveAttribute('data-id', first ?? '');
  await undo.click();
  await expect(turn).toHaveAttribute('data-id', first ?? '');
  await expect(page.locator('.slip-notice')).toContainText('переход хода');

  const figures = await page.locator('.faces li').count();
  await page.locator('.faces li.side-hostile .face').first().click();
  await page.getByRole('button', { name: 'Убрать из боя' }).click();
  await expect(page.locator('.faces li')).toHaveCount(figures - 1);
  await undo.click();
  await expect(page.locator('.faces li')).toHaveCount(figures);
});

test('an initiative rolled with real dice is typed over the book’s', async ({ page }) => {
  await startFight(page);
  const last = page.locator('.faces li').last().locator('.face');
  const id = await last.getAttribute('data-id');
  const active = await page.locator('.faces li.is-turn .face').getAttribute('data-id');
  await last.click();
  await page.locator('.slip .init-edit').click();
  await expect(page.locator('.slip h3')).toHaveText('Инициатива');
  await type(page, '30');
  await expect(page.locator('.faces li').first().locator('.face')).toHaveAttribute(
    'data-id',
    id ?? '',
  );
  await expect(page.locator('.faces li').first().locator('.face-init')).toHaveText('30');
  // The turn stays with the figure that had it.
  await expect(page.locator('.faces li.is-turn .face')).toHaveAttribute('data-id', active ?? '');
});

test('a hero taken out joins again, and an ending pressed too early is taken back', async ({
  page,
}) => {
  await startFight(page);
  const figures = await page.locator('.faces li').count();
  await page.locator('.faces li.side-party .face').first().click();
  const name = await page.locator('.slip .slip-head h3').innerText();
  await page.getByRole('button', { name: 'Убрать из боя' }).click();
  await expect(page.locator('.faces li')).toHaveCount(figures - 1);
  await page.locator('[data-act="fight-join-open"]').click();
  await page.locator('[data-act="fight-join"][data-kind="hero"]', { hasText: name }).click();
  await expect(page.locator('.faces li')).toHaveCount(figures);
  await expect(page.locator(`.faces .face[aria-label^="${name},"]`)).toBeVisible();
  // Nobody is left to join: the list of heroes is gone.
  await page.locator('[data-act="fight-join-open"]').click();
  await expect(page.locator('[data-act="fight-join"][data-kind="hero"]')).toHaveCount(0);

  await page.locator('[data-act="fight-end-ask"]').click();
  await page.locator('[data-act="fight-end"]').click();
  await expect(page.locator('.summary-lead')).toBeVisible();
  await page.getByRole('button', { name: 'Вернуться в бой' }).click();
  await expect(page.locator('.fsheet .faces li')).toHaveCount(figures);
  await expect(page.locator('.summary-lead')).toHaveCount(0);
});

test('the shelf asks before a book is removed or a state file loaded', async ({ page }) => {
  await page.goto('/');
  const shelf = page.locator('.shelf-book');
  await expect(page.locator('.shelf-book[data-book="lighthouse"]')).toBeVisible();
  const bookCount = await shelf.count();
  await page.locator('input[data-add]').setInputFiles(await importedBook());
  await expect(shelf).toHaveCount(bookCount + 1);
  const remove = page.locator(`[data-remove="${importedId}"]`);
  await remove.click();
  await expect(remove).toContainText('Нажмите ещё раз');
  await expect(shelf).toHaveCount(bookCount + 1);
  await remove.click();
  await expect(shelf).toHaveCount(bookCount);
  await expect(remove).toHaveCount(0);

  const file = {
    kind: 'ltw-table-state',
    version: 1,
    saved: '2026-12-01T19:00:00.000Z',
    entries: { 'ltw-table:page:lighthouse': '7' },
  };
  const load = async () => {
    await page.locator('input[data-load]').setInputFiles({
      name: 'стол.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(file)),
    });
  };
  const kept = () => page.evaluate(() => localStorage.getItem('ltw-table:page:lighthouse'));
  const before = await kept();
  await load();
  const note = page.locator('.shelf-note');
  await expect(note).toContainText('В файле 1 записей от 01.12.2026');
  await note.getByRole('button', { name: 'Оставить как есть' }).click();
  await expect(note).toHaveText('Состояние стола осталось как было.');
  expect(await kept()).toBe(before);
  await load();
  await note.getByRole('button', { name: 'Загрузить' }).click();
  await expect(note).toHaveText('Состояние загружено: 1 записей.');
  expect(await kept()).toBe('7');

  // A table that holds something is kept among the device's copies before a file takes its place
  // (offline Stage 1540).
  await page.locator('input[data-load]').setInputFiles({
    name: 'стол.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...file, entries: { 'ltw-table:page:lighthouse': '9' } })),
  });
  await note.getByRole('button', { name: 'Загрузить' }).click();
  await expect(note).toHaveText(
    'Состояние загружено: 1 записей. Прежнее осталось среди копий стола.',
  );
  expect(await kept()).toBe('9');
  await expect(page.locator('.shelf-copies summary')).toContainText(': 1');
  await page.locator('.shelf-copies summary').click();
  await expect(page.locator('.shelf-copies li')).toContainText('перед загрузкой файла');
});
