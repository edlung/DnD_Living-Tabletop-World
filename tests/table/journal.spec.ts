import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1380 (ADR 0082): the evening's log written by the book itself, «в прошлый раз» when
 * the book opens on a new evening, and the pace line on a scene.
 */
test('a book opened on a new evening tells what happened last time and opens where it stopped', async ({
  page,
}) => {
  const day = Date.now() - 26 * 3_600_000;
  const lines = [
    { at: day, kind: 'scene', text: 'Вечер первый', leaf: 'chapter:1', chapter: 1 },
    { at: day + 600_000, kind: 'fight', text: 'Бой «Смотрители причала» окончен: раундов 3' },
    {
      at: day + 1_800_000,
      kind: 'scene',
      text: 'Вечер первый · вторая сцена',
      leaf: 'scene:1:1',
      chapter: 1,
    },
  ];
  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('ltw-table:journal:lighthouse', JSON.stringify(seed));
    sessionStorage.setItem('seeded', '1');
  }, lines);
  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.toast')).toContainText('Прошлый вечер за столом');
  await page.locator('.toast').getByRole('button', { name: 'В прошлый раз' }).click();
  const slip = page.getByRole('dialog', { name: 'Журнал вечеров' });
  const last = slip.locator('.last-time');
  await expect(last).toContainText('Остановились: Вечер первый · вторая сцена');
  await expect(last).toContainText('Бой «Смотрители причала» окончен');
  await last.getByRole('button', { name: 'Открыть, где остановились' }).click();
  await expect(slip).toHaveCount(0);
  await expect(page.locator('.page.left .page-body')).toContainText('Сцена 2 из');

  // The new evening is not begun yet: the DM may be reading. Once begun from the middle of a
  // chapter it is on time, not «ahead».
  await expect(page.locator('.pace.is-idle')).toContainText('Вечер не начат');
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await expect(page.locator('.toast').last()).toContainText('Вечер начат');
  await expect(page.locator('.pace')).toContainText('в графике');
});

test('reading ahead is not logged; the table’s first act begins the evening, a press ends it', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="story"]').click();
  // Offline Stage 1530 (ADR 0093): the evening's opening and a scene read ahead of the evening.
  await expect(page.locator('.pace.is-idle')).toContainText('книгу можно читать заранее');
  await page.locator('[data-act="next"]').click();
  await expect(page.locator('.pace.is-idle')).toBeVisible();
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  const slip = page.getByRole('dialog', { name: 'Журнал вечеров' });
  await expect(slip).toContainText('Журнал пуст');
  await expect(slip.locator('.journal-evening')).toHaveCount(0);
  await page.keyboard.press('Escape');

  // A picture on the TV is the table's act: the evening begins with the scene open then.
  await page.locator('.page.right .cast').first().click();
  await expect(page.locator('.toast').last()).toContainText('Вечер начат');
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  const evening = slip.locator('.journal-evening').first();
  await expect(evening.locator('li[data-kind="scene"]')).toHaveCount(1);
  await expect(evening.locator('li[data-kind="tv"]').first()).toContainText('На ТВ:');
  await expect(slip.locator('.journal-now')).toContainText('Вечер идёт');
  await page.keyboard.press('Escape');

  await page.locator('[data-act="next"]').click();
  await expect(page.locator('.pace')).not.toHaveClass(/is-idle/);
  await page.getByRole('button', { name: 'С этой минуты' }).click();
  await expect(page.locator('.pace')).toContainText('в графике');

  // «Закончить вечер»: the next scene opened is reading again, and the evening is «в прошлый раз».
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await slip.getByRole('button', { name: 'Закончить вечер' }).click();
  await expect(slip.locator('.journal-now')).toHaveCount(0);
  await expect(slip.locator('.last-time')).toBeVisible();
  await expect(slip.locator('li[data-kind="end"]')).toHaveText(/Вечер закончен/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.pace.is-idle')).toBeVisible();
});

test('an evening that was only a try of the book is taken out', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  // The toast's own way back.
  await page.locator('.toast').last().getByRole('button', { name: 'Это проба' }).click();
  await expect(page.locator('.pace.is-idle')).toBeVisible();
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  const slip = page.getByRole('dialog', { name: 'Журнал вечеров' });
  await expect(slip).toContainText('Журнал пуст');
  await page.keyboard.press('Escape');

  // And the slip's: the first press asks, the second takes the evening out.
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  const drop = slip.locator('[data-journal="drop"]');
  await drop.click();
  await expect(drop).toHaveText('Нажмите ещё раз — записи этого вечера сотрутся');
  await expect(slip.locator('.journal-evening')).toHaveCount(1);
  await drop.click();
  await expect(slip).toContainText('Журнал пуст');
  await page.keyboard.press('Escape');
  await expect(page.locator('.pace.is-idle')).toBeVisible();
});
