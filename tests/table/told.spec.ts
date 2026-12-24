import { expect, test } from '@playwright/test';

import { keptTable, tableOf } from './evening-steps.ts';
import { begin, openBook, press, seen, tab } from './the-book.ts';

/**
 * The table is told of its own evenings (ADR 0099): «В прошлый раз», «Итог вечера» and, after the
 * book's last evening, «Конец истории» lie on the table as a leaf of the chronicle, and the chronicle
 * prints. The master's notes, the numbers of rolls and the fallen never go with them.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const day = Date.now() - 26 * 3_600_000;
const M = 60_000;
const yesterday = [
  { at: day, kind: 'scene', text: 'Вечер первый', leaf: 'chapter:1', chapter: 1 },
  {
    at: day + 5 * M,
    kind: 'scene',
    text: 'Вечер первый · Ваш стол на празднике',
    leaf: 'scene:1:0',
    chapter: 1,
  },
  { at: day + 40 * M, kind: 'fight', text: 'Бой «Смотрители причала» начат' },
  {
    at: day + 60 * M,
    kind: 'fight',
    text: 'Бой «Смотрители причала» окончен: раундов 3, пали: Финн Меднолист',
  },
  { at: day + 70 * M, kind: 'note', text: 'Секрет мастера: ключ у лиса' },
  { at: day + 75 * M, kind: 'roll', text: 'Финн: Внимательность — 17' },
  {
    at: day + 90 * M,
    kind: 'scene',
    text: 'Вечер первый · Три одинаковых звона',
    leaf: 'scene:1:1',
    chapter: 1,
  },
  { at: day + 150 * M, kind: 'end', text: 'Вечер закончен' },
];

test('«В прошлый раз» goes to the table without the master’s notes', async ({ page }) => {
  await keptTable(page, { 'journal:lighthouse': yesterday });
  const errors = await openBook(page);
  await tab(page, 'journal');
  await press(page, '[data-act="journal"]');
  const slip = page.getByRole('dialog', { name: 'Летопись вечеров' });
  // The master reads the whole of it, and is told what the table will not get.
  await expect(slip.locator('.last-time')).toContainText('Секрет мастера: ключ у лиса');
  await expect(slip.locator('.told-hint')).toContainText('Заметки остаются у вас');
  await slip.locator('.last-time [data-act="cast"]').click();
  await expect(slip).toHaveCount(0);

  const tv = await tableOf(page);
  const leaf = tv.locator('.t-leaf');
  await expect(leaf).toHaveClass(/is-last/);
  await expect(leaf.locator('header p')).toHaveText('В прошлый раз');
  await expect(leaf.locator('h2')).toHaveText('Вечер, который забыл закончиться');
  await expect(leaf.locator('.t-leaf-scenes span')).toHaveText([
    'Ваш стол на празднике',
    'Три одинаковых звона',
  ]);
  await expect(leaf.locator('.t-leaf-lines li')).toHaveText(['Бои: Смотрители причала']);
  await expect(leaf).not.toContainText('Секрет');
  await expect(leaf).not.toContainText('пали');
  await expect(leaf).not.toContainText('17');
  await tv.close();

  // Read while everyone sits down it begins nothing; told in an evening it is written down.
  await tab(page, 'gather');
  await begin(page);
  await tab(page, 'journal');
  await seen(page, '[data-act="cast"][data-view*="told"]').first().click();
  await expect(page.locator('.annals li.is-tv').first()).toContainText('На столе: В прошлый раз');
  expect(errors).toEqual([]);
});

test('an evening’s ending tells the table «Итог вечера», the book’s last one «Конец истории»', async ({
  page,
}) => {
  // The book stands at its last evening's ending, the table in the middle of that evening.
  const now = Date.now();
  await keptTable(page, {
    'journal:lighthouse': [
      ...yesterday,
      {
        at: now - 50 * M,
        kind: 'scene',
        text: 'Вечер двенадцатый · Последний фонарь',
        leaf: 'scene:12:0',
        chapter: 12,
      },
      { at: now - 20 * M, kind: 'roll', text: 'Тэс: Ловкость — 12' },
      { at: now - M, kind: 'tv', text: 'На ТВ: Карта мира' },
    ],
    'pagekey:lighthouse': 'ending:12',
  });
  const errors = await openBook(page);
  const close = page.locator('.close-evening');
  await expect(close).toBeVisible();
  const tv = await tableOf(page);
  // While the evening goes on the one press is «Закончить вечер»; the rest is «По отдельности».
  await close.locator('.close-apart summary').click();
  await close.locator('[data-act="cast"][data-view*="tonight"]').click();
  const leaf = tv.locator('.t-leaf');
  await expect(leaf).toHaveClass(/is-tonight/);
  await expect(leaf.locator('header p')).toHaveText('Вечер двенадцатый, сегодня за столом');
  await expect(leaf.locator('li p')).toHaveText([
    /^За столом: \d+ мин · бросков: 1$/,
    'Сцены: Последний фонарь',
  ]);

  await close.locator('[data-act="cast"][data-view*="story"]').click();
  await expect(leaf).toHaveClass(/is-story/);
  await expect(leaf.locator('header p')).toHaveText('Конец истории');
  await expect(leaf.locator('h2')).toHaveText('Маяк Между Ветрами');
  await expect(leaf.locator('li p').first()).toHaveText('Вечеров за столом: 2');
  await expect(leaf.locator('li p').last()).toHaveText(
    /^Герои: Финн Меднолист, Тэс Быстрый Стежок/,
  );
  await expect(leaf.locator('.t-leaf-faces li')).toHaveCount(4);
  await tv.close();

  // The same words from the chronicle while the evening goes on.
  await tab(page, 'journal');
  await expect(page.locator('.leaf.r')).toContainText('Вечер идёт');
  await expect(seen(page, '.leaf.r [data-act="cast"][data-view*="tonight"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('an evening that is not the book’s last has no «Конец истории»', async ({ page }) => {
  await keptTable(page, { 'journal:lighthouse': yesterday, 'pagekey:lighthouse': 'ending:1' });
  await openBook(page);
  await tab(page, 'story');
  // The evening played to this page is over: its summary stays to be shown again.
  const close = page.locator('.close-evening');
  await expect(close).toHaveAttribute('data-state', 'ended');
  await expect(close.locator('[data-act="cast"][data-view*="tonight"]')).toBeVisible();
  await expect(close.locator('[data-act="cast"][data-view*="story"]')).toHaveCount(0);
});

test('the chronicle prints, the table’s keepsake', async ({ page }) => {
  await page.goto('/#print-lighthouse');
  const pick = page.locator('.print-pick input[data-part="chronicle"]');
  await expect(pick).toBeDisabled();
  await expect(page.locator('.print-pick').first()).toContainText('Хроника (ещё не играли)');

  await keptTable(page, { 'journal:lighthouse': yesterday });
  await page.reload();
  await expect(page.locator('.print-pick').first()).toContainText('Хроника (встреч: 1)');
  await expect(page.locator('.print-page.chronicle')).toHaveCount(0);
  await pick.check();
  await expect(page.locator('.print-count')).toContainText('хроника');
  const sheet = page.locator('.print-page.chronicle');
  await expect(sheet.locator('h2')).toHaveText('Хроника');
  await expect(sheet.locator('.chronicle-evening')).toHaveCount(1);
  await expect(sheet.locator('.chronicle-evening h3')).toContainText('Встреча 1');
  await expect(sheet.locator('.chronicle-evening')).toContainText('Три одинаковых звона');
  await expect(sheet.locator('.chronicle-evening')).toContainText('Смотрители причала');
  await expect(sheet).not.toContainText('Секрет мастера');
  await expect(sheet).not.toContainText('пали');
});
