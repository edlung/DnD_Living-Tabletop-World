import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stage 1610 (ADR 0099): the table is told of its own evenings. «В прошлый раз» and «Итог
 * вечера» go from the journal to the TV as a card of words, the book's last evening adds «Конец
 * истории», and the journal prints as «Хроника». The DM's notes and the fallen never go with them.
 */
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

async function seed(page: Page, more: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript(
    ({ lines, extra }) => {
      if (sessionStorage.getItem('seeded')) return;
      localStorage.setItem('ltw-table:journal:lighthouse', JSON.stringify(lines));
      for (const [key, value] of Object.entries(extra))
        localStorage.setItem(`ltw-table:${key}`, JSON.stringify(value));
      sessionStorage.setItem('seeded', '1');
    },
    { lines: yesterday, extra: more },
  );
}

/** The TV of the same device, in a tab of its own. */
async function tvOf(page: Page): Promise<Page> {
  const tv = await page.context().newPage();
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.tv .tv-stage > *').last()).toBeVisible();
  return tv;
}

test('«В прошлый раз» goes from the journal to the TV without the DM’s notes', async ({ page }) => {
  await seed(page);
  await page.goto('/#dm-lighthouse');
  await page.locator('.toast').getByRole('button', { name: 'В прошлый раз' }).click();
  const slip = page.getByRole('dialog', { name: 'Журнал вечеров' });
  await expect(slip.locator('.last-time')).toContainText('Секрет мастера: ключ у лиса');
  await expect(slip.locator('.told-hint')).toContainText('Заметки остаются у вас');
  await slip.getByRole('button', { name: 'Напомнить столу на ТВ' }).click();
  await expect(slip).toHaveCount(0);
  // Telling the table is the evening's first act.
  await expect(page.locator('.toast').last()).toContainText('Вечер начат');

  const tv = await tvOf(page);
  // The newest layer: the one before it fades out under it.
  const told = tv.locator('.tv-told').last();
  await expect(told.locator('.tv-eyebrow')).toHaveText('В прошлый раз');
  await expect(told.locator('h1')).toHaveText('Вечер первый · Вечер, который забыл закончиться');
  await expect(told.locator('li')).toHaveText([
    'Побывали Ваш стол на празднике',
    'Бои Смотрители причала',
    'Остановились Три одинаковых звона',
  ]);
  await expect(told).not.toContainText('Секрет');
  await expect(told).not.toContainText('пали');
  await expect(told).not.toContainText('17');
  await tv.close();

  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await expect(slip.locator('.journal-evening').first().locator('li[data-kind="tv"]')).toHaveText(
    /На ТВ: В прошлый раз/,
  );
});

test('an evening’s ending tells the table «Итог вечера», the book’s last one «Конец истории»', async ({
  page,
}) => {
  // The book stands at its last evening's ending, the table in the middle of that evening.
  const now = Date.now();
  await page.addInitScript(
    ({ lines }) => {
      if (sessionStorage.getItem('seeded')) return;
      localStorage.setItem('ltw-table:journal:lighthouse', JSON.stringify(lines));
      localStorage.setItem('ltw-table:pagekey:lighthouse', JSON.stringify('ending:12'));
      sessionStorage.setItem('seeded', '1');
    },
    {
      lines: [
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
    },
  );
  await page.goto('/#dm-lighthouse');
  const close = page.locator('.close-evening');
  await expect(close).toBeVisible();
  const tv = await tvOf(page);
  // While the evening goes on the one press is «Закончить вечер»; the rest is «По отдельности».
  await close.locator('.close-apart summary').click();
  await close.getByRole('button', { name: 'Итог вечера на ТВ' }).click();
  // The newest layer: the one before it fades out under it.
  const told = tv.locator('.tv-told').last();
  await expect(told.locator('.tv-eyebrow')).toHaveText('Итог вечера');
  await expect(told.locator('li')).toHaveText([
    /^За столом \d+ мин · бросков: 1$/,
    'Сцены Последний фонарь',
  ]);

  await close.getByRole('button', { name: 'Конец истории на ТВ' }).click();
  await expect(told.locator('.tv-eyebrow')).toHaveText('Конец истории');
  await expect(told.locator('h1')).toHaveText('Маяк Между Ветрами');
  await expect(told.locator('li').first()).toHaveText('Вечеров за столом 2');
  await expect(told.locator('li').last()).toHaveText(/^Герои Финн Меднолист, Тэс Быстрый Стежок/);
  await tv.close();

  // The same words from the journal's slip while the evening goes on.
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  const slip = page.getByRole('dialog', { name: 'Журнал вечеров' });
  await expect(slip.locator('.journal-now')).toContainText('Вечер идёт');
  await expect(
    slip.locator('.journal-now').getByRole('button', { name: 'Итог вечера на ТВ' }),
  ).toBeVisible();
});

test('an evening that is not the book’s last has no «Конец истории»', async ({ page }) => {
  await seed(page, { 'pagekey:lighthouse': 'ending:1' });
  await page.goto('/#dm-lighthouse');
  const close = page.locator('.close-evening');
  await expect(close).toBeVisible();
  // The evening played to this spread is over: its summary stays to be shown (playtest finding 14).
  await expect(close).toHaveAttribute('data-state', 'ended');
  await expect(close.getByRole('button', { name: 'Итог вечера на ТВ' })).toBeVisible();
  await expect(close.getByRole('button', { name: 'Конец истории на ТВ' })).toHaveCount(0);
});

test('the journal prints as «Хроника», the table’s keepsake', async ({ page }) => {
  await page.goto('/#print-lighthouse');
  const pick = page.getByLabel(/^Хроника/);
  await expect(pick).toBeDisabled();
  await expect(page.locator('.print-pick').first()).toContainText('Хроника (ещё не играли)');

  await seed(page);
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
