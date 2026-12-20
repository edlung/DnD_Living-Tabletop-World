import { expect, test, type Page } from '@playwright/test';

async function scene(dm: Page) {
  await dm.locator('.bookmarks [data-act="contents"]').click();
  await dm.locator('.page.left button', { hasText: 'Вечер первый' }).click();
  await dm.locator('.scene-list button', { hasText: 'Пристань и маленький выбор' }).click();
}

const storedFight = (dm: Page) =>
  dm.evaluate(() => {
    const key = Object.keys(localStorage).find((key) => key.startsWith('ltw-table:fight:'));
    if (!key) throw new Error('No saved encounter');
    return localStorage.getItem(key);
  });

test('the DM can show the world map, play on, reload and return the same encounter to the TV', async ({
  page: dm,
  context,
}) => {
  await dm.goto('/#dm-lighthouse');
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await scene(dm);
  await dm.locator('.fight-card .primary').click();
  const faces = dm.locator('.faces li');
  const board = tv.locator('.tv-stage > .tv-fight:not(.is-leaving)');
  await expect(board).toBeVisible();
  const initial = await faces.count();
  expect(initial).toBeGreaterThan(2);

  await dm.locator('.faces li.side-hostile .face').first().click();
  const hp = dm.locator('.slip .slip-hp b');
  const full = await hp.innerText();
  await dm.getByRole('button', { name: 'Урон', exact: true }).click();
  await dm.locator('.keypad [data-key="2"]').click();
  await dm.locator('.keypad [data-key="ok"]').click();
  await expect(hp).not.toHaveText(full);
  await dm.locator('[data-act="fight-conditions"]').click();
  await dm.locator('[data-rounds="none"]').click();
  await dm.locator('[data-condition="prone"]').click();
  await expect(board.locator('.token-tag')).toHaveText('Сбит с ног');

  await dm.locator('[data-monitor="menu"]').click();
  await dm.locator('[data-monitor="map"]').click();
  const map = tv.locator('.tv-stage > .tv-map:not(.is-leaving)');
  await expect(map).toBeVisible();
  await dm.locator('[data-act="fight-join-open"]').click();
  await dm.locator('[data-act="fight-join"][data-kind="foe"]').first().click();
  await expect(faces).toHaveCount(initial + 1);
  for (let i = 0; i < initial + 2; i++) await dm.locator('[data-act="fight-next"]').click();
  await expect(dm.locator('.round-label b')).toHaveText('2');
  await expect(map).toBeVisible();
  const saved = await storedFight(dm);
  const initiative = await faces.locator('.face-init').allTextContents();
  const active = await faces.evaluateAll((rows) =>
    rows.findIndex((row) => row.classList.contains('is-turn')),
  );
  expect(active).toBeGreaterThanOrEqual(0);

  await dm.reload();
  await expect(faces).toHaveCount(initial + 1);
  await expect(map).toBeVisible();
  await dm.locator('.fsheet [data-act="cast"]').click();
  await expect(board.locator('.tv-order li')).toHaveCount(initial + 1);
  await expect(board.locator('.tv-fight-head')).toContainText('раунд 2');
  await dm.locator('[data-monitor="menu"]').click();
  await dm.locator('[data-monitor="map"]').click();
  await expect(map).toBeVisible();

  await scene(dm);
  await expect(dm.locator('.fight-card .primary')).toHaveText('Продолжить бой');
  await dm.locator('.fight-card .primary').click();
  await expect(board).toBeVisible();
  await expect(faces).toHaveCount(initial + 1);
  await expect(dm.locator('.round-label b')).toHaveText('2');
  expect(await faces.locator('.face-init').allTextContents()).toEqual(initiative);
  expect(await storedFight(dm)).toBe(saved);
  await expect(board.locator('.tv-order li')).toHaveCount(initial + 1);
  await expect(board.locator('.tv-order li').nth(active)).toHaveClass(/is-turn/);
  await expect(board.locator('.token-tag')).toHaveText('Сбит с ног');
  await expect(board).not.toContainText(/\d+\s*\/\s*\d+/);

  await dm.locator('[data-act="fight-end-ask"]').click();
  await dm.getByRole('button', { name: 'Закончить и подвести итог' }).click();
  await scene(dm);
  await expect(dm.locator('.fight-card .primary')).toHaveText('Итог боя');
  await dm.locator('.fight-card .primary').click();
  await expect(dm.locator('.summary-lead')).toContainText('Раундов: 2');
  await expect(dm.locator('.summary-table tbody tr')).toHaveCount(initial + 1);
  await dm.getByRole('button', { name: 'Закрыть итог' }).click();
  await scene(dm);
  await expect(dm.locator('.fight-card .primary')).toHaveText('Начать бой');
});
