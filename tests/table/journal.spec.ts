import { expect, test } from '@playwright/test';

import { keptTable, sceneName, toPage } from './evening-steps.ts';
import { begin, openBook, press, seen, still, tab } from './the-book.ts';

/**
 * The chronicle writes itself (ADR 0082, ADR 0093): what a new evening is told of the last one, that
 * reading ahead leaves no line, that the table's first act begins an evening and a press ends it,
 * and that an evening which was only a try is taken out.
 */
const DAY = 26 * 3_600_000;

test('a book opened on a new evening tells what happened last time and opens where it stopped', async ({
  page,
}) => {
  const at = Date.now() - DAY;
  await keptTable(page, {
    'journal:lighthouse': [
      { at, kind: 'scene', text: 'Вечер первый', leaf: 'chapter:1', chapter: 1 },
      { at: at + 600_000, kind: 'fight', text: 'Бой «Смотрители причала» окончен: раундов 3' },
      {
        at: at + 1_800_000,
        kind: 'scene',
        text: 'Вечер первый · вторая сцена',
        leaf: 'scene:1:1',
        chapter: 1,
      },
    ],
  });
  const errors = await openBook(page);
  // The first page offers to tell the table of the last evening; nothing is begun by opening.
  await expect(page.locator('.gather')).toBeVisible();
  await expect(seen(page, '[data-act="cast"][data-view*="told"]').first()).toBeVisible();
  await tab(page, 'journal');
  await press(page, '[data-act="journal"]');
  const slip = page.getByRole('dialog', { name: 'Летопись вечеров' });
  const last = slip.locator('.last-time');
  await expect(last).toContainText('Остановились: Вечер первый · вторая сцена');
  await expect(last).toContainText('Бой «Смотрители причала» окончен');
  await last.locator('[data-act="go"]').click();
  await expect(slip).toHaveCount(0);
  await still(page);
  await expect(sceneName(page)).toHaveText('Три одинаковых звона');

  // The new evening is not begun yet: the master may be reading. It begins from this very scene.
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await tab(page, 'gather');
  await expect(seen(page, '[data-act="g-begin"]').first()).toContainText('Три одинаковых звона');
  await begin(page);
  await expect(sceneName(page)).toHaveText('Три одинаковых звона');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');
  expect(errors).toEqual([]);
});

test('a scene says how the evening goes against the book’s plan', async ({ page }) => {
  await openBook(page);
  await toPage(page, 1, 2);
  await tab(page, 'gather');
  await press(page, '[data-act="g-begin"][data-at]');
  // Begun from the middle of a chapter it is on time, not «ahead».
  await expect(page.locator('.pace')).toContainText('в графике');
  // Half an hour later than the scene's own stretch the page says so.
  await page.evaluate(() => {
    const key = 'ltw-table:journal:lighthouse';
    const lines = JSON.parse(localStorage.getItem(key) ?? '[]') as { at: number }[];
    const back = lines.map((line) => ({ ...line, at: line.at - 80 * 60_000 }));
    localStorage.setItem(key, JSON.stringify(back));
  });
  await page.reload();
  await expect(page.locator('.pace')).toContainText('отстаёте на');
  // The chronicle counts the plan anew from the scene that lies open.
  await tab(page, 'journal');
  await expect(page.locator('.leaf.r')).toContainText('По плану книги вы отстаёте на');
  await press(page, '[data-act="pace-reset"]');
  await tab(page, 'story');
  await expect(page.locator('.pace')).toContainText('в графике');
});

test('reading ahead is not logged; the master begins the evening, a press ends it', async ({
  page,
}) => {
  const errors = await openBook(page);
  await tab(page, 'story');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await toPage(page, 1, 1);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await tab(page, 'journal');
  await expect(page.locator('.annals li')).toHaveCount(0);
  await press(page, '[data-act="journal"]');
  const slip = page.getByRole('dialog', { name: 'Летопись вечеров' });
  await expect(slip).toContainText('Летопись пуста');
  await expect(slip.locator('.journal-evening')).toHaveCount(0);
  await page.keyboard.press('Escape');

  // A picture on the TV begins nothing by itself: the book offers it, with the scene open then.
  await tab(page, 'story');
  await seen(page, '.toTable').first().click();
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await page.locator('.toast').last().getByRole('button', { name: 'Начать вечер' }).click();
  await still(page);
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер идёт');
  await tab(page, 'journal');
  await expect(page.locator('.annals li.is-scene')).toHaveCount(1);
  await expect(page.locator('.annals li.is-scene')).toContainText('Ваш стол на празднике');
  await expect(page.locator('.annals li.is-tv').first()).toContainText('На столе:');
  await expect(page.locator('.leaf.r')).toContainText('Вечер идёт');

  // «Закончить вечер»: the next scene opened is reading again, and the evening is «в прошлый раз».
  await press(page, '[data-act="evening-end"]');
  await tab(page, 'journal');
  await expect(page.locator('.annals li.is-end')).toContainText('Вечер закончен');
  await press(page, '[data-act="journal"]');
  await expect(slip.locator('.journal-now')).toHaveCount(0);
  await expect(slip.locator('.last-time')).toBeVisible();
  await page.keyboard.press('Escape');
  const lines = await page.locator('.annals li').count();
  await toPage(page, 1, 2);
  await expect(page.locator('.leaf.r .run')).not.toContainText('Вечер идёт');
  await tab(page, 'journal');
  await expect(page.locator('.annals li')).toHaveCount(lines);
  expect(errors).toEqual([]);
});

test('an evening that was only a try of the book is taken out', async ({ page }) => {
  await openBook(page);
  await begin(page);
  // Closed at once, it is offered on the same page to be taken out.
  await tab(page, 'gather');
  await press(page, '[data-act="evening-end"]');
  await press(page, '[data-act="g-drop"]');
  await expect(page.locator('.leaf.r')).toContainText('Вечер не начат');
  await tab(page, 'journal');
  await expect(page.locator('.annals li')).toHaveCount(0);

  // And the slip's, for an evening begun by its seal: the first press asks, the second takes it out.
  await tab(page, 'gather');
  await begin(page);
  await tab(page, 'journal');
  await press(page, '[data-act="journal"]');
  const slip = page.getByRole('dialog', { name: 'Летопись вечеров' });
  const drop = slip.locator('[data-journal="drop"]');
  await drop.click();
  await expect(drop).toHaveText('Нажмите ещё раз — записи этого вечера сотрутся');
  await expect(slip.locator('.journal-evening')).toHaveCount(1);
  await drop.click();
  await expect(slip).toContainText('Летопись пуста');
  await page.keyboard.press('Escape');
  await expect(page.locator('.leaf.r')).toContainText('Вечер не начат');
  await expect(page.locator('.annals li')).toHaveCount(0);
});

test('the evening begins at the page the master has opened', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await toPage(page, 1, 'ending');
  await press(page, '.close-evening [data-act="evening-end"]');
  await toPage(page, 1, 2);
  await tab(page, 'gather');
  // The great seal goes on by the book; the page that lies open can be begun with as well.
  await expect(seen(page, '[data-act="g-begin"]').first()).toContainText('Начать вечер второй');
  const here = '[data-act="g-begin"][data-at]';
  await expect(seen(page, here)).toContainText('Три одинаковых звона');
  await press(page, here);
  await expect(sceneName(page)).toHaveText('Три одинаковых звона');
});
