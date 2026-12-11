import { expect, test, type Page } from '@playwright/test';

async function cast(dm: Page, control: string) {
  await dm.locator('[data-monitor="menu"]').click();
  await dm.locator('[data-monitor="' + control + '"]').click();
}

async function newGroup(dm: Page, name: string) {
  await dm.goto('/#start');
  await dm
    .locator('.shelf-book[data-book="lighthouse"]')
    .getByRole('button', { name: /^(Группы игроков|Группа:)/ })
    .click();
  const groups = dm.getByRole('dialog', { name: /Группы игроков/ });
  await groups.getByLabel('Новая группа — книга с первой страницы').fill(name);
  await groups.getByRole('button', { name: 'Начать для новой группы' }).click();
  await groups.getByRole('button', { name: 'Закрыть' }).click();
  await dm
    .locator('.shelf-book[data-book="lighthouse"]')
    .getByRole('link', { name: 'Книга мастера' })
    .click();
}

test('two groups keep their own frame, dice and presence through a TV reload', async ({
  page,
  context,
}) => {
  const first = page,
    second = await context.newPage();
  await newGroup(first, 'Первая группа');
  await newGroup(second, 'Вторая группа');
  const a = await context.newPage(),
    b = await context.newPage();
  await a.goto('/#tv-lighthouse.1');
  await expect(first.locator('.dm')).toHaveClass(/is-live/);
  await expect(second.locator('.dm')).not.toHaveClass(/is-live/);
  await b.goto('/#tv-lighthouse.2');
  await expect(second.locator('.dm')).toHaveClass(/is-live/);
  await cast(first, 'map');
  await cast(second, 'black');
  const frame = (p: Page) => p.locator('.tv-stage > :last-child');
  await expect(frame(a)).toHaveClass(/map/);
  await expect(frame(b)).toHaveClass(/black/);
  await a.reload();
  await b.reload();
  await expect(frame(a)).toHaveClass(/map/);
  await expect(frame(b)).toHaveClass(/black/);
  await first.getByRole('button', { name: 'Добавить к20' }).click();
  await first.getByRole('button', { name: 'На стол', exact: true }).click();
  await expect(first.locator('.monitor-roll')).toBeVisible();
  await expect(second.locator('.monitor-roll')).toBeHidden();
  await expect(a.locator('.throw')).toBeVisible();
  await expect(b.locator('.throw')).toHaveCount(0);
  await cast(second, 'cover');
  await expect(frame(b)).toHaveClass(/cover/);
  await expect(frame(a)).toHaveClass(/map/);
});
