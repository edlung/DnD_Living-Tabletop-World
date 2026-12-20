import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * «Пропавший караван» (ADR 0115): a book for three players or for one. The shelf says so, the
 * title page asks which, and one player about the companion; the fights follow the answer.
 */
const pack = fileURLToPath(
  new URL('../../apps/table/packs-out/ravenford.ltwbook', import.meta.url),
);

test('a book for three or for one: the shelf, the companion, the fights for each', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const tile = page.locator('.shelf-book[data-book="ravenford"]');
  if (!(await tile.count())) await page.locator('input[data-add]').setInputFiles(pack);
  await expect(tile.locator('.shelf-length')).toHaveText(
    '3 вечера · по 2 часа · для одного или трёх игроков',
  );
  await expect(tile).toHaveAttribute('data-sizes', '1 3');

  await page.goto('/#dm-ravenford');
  const left = page.locator('.page.left');
  const players = left.getByRole('group', { name: 'Сколько игроков за столом' });
  const who = left.getByRole('group', { name: 'Кто играет' });
  // Three at the table: two men and a woman, and nobody is a companion.
  await expect(players.getByRole('button', { name: 'Трое' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(3);
  await expect(who).toContainText('Тобин Нокс');
  await expect(left.locator('.facts')).not.toContainText('Спутник');

  // One player: the companion walks beside, and can be left out.
  await players.getByRole('button', { name: 'Один' }).click();
  const companion = left.getByRole('group', { name: 'Идёт ли с героем спутник' });
  await expect(companion.getByRole('button', { name: 'Идёт рядом' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(2);
  await expect(who.locator('.who-hero').first()).toContainText('Бранн Айронвейл');

  // Alone: the man the book is written for stays, and the fights are counted for one.
  await companion.getByRole('button', { name: 'Без спутника' }).click();
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(who.locator('[aria-pressed="true"]')).toContainText('Бранн Айронвейл');

  // The other hero alone: in first, then the one who leaves out.
  await who.getByRole('button', { name: /Эловен/ }).click();
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(2);
  await who.getByRole('button', { name: /Бранн/ }).click();
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(who.locator('[aria-pressed="true"]')).toContainText('Эловен Старвиспер');

  // The ambush is counted for one hero, and the board has that hero and two foes.
  await page.locator('.bookmark[data-part="fights"]').click();
  await expect(left).toContainText('Засада на дороге');
  await expect(left).toContainText('Расчёт для 1 героя 3-го уровня');
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await expect(page.locator('.sheet-layer .face')).toHaveCount(3);
});
