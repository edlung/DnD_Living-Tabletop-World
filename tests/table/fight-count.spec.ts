import { expect, test, type Page } from '@playwright/test';

import { figure, slip } from './fight-hand.ts';
import { openBook, press, seen, tab, tool } from './the-book.ts';

/**
 * Offline Stages 1640 and 1760 (ADR 0104): a book's fights are counted for the party that plays
 * them. The fight's page says what the count is — for how many heroes of which level, how long, what
 * it costs — the foes have the numbers the count gave and their leader a move, the book's last fight
 * is the hard one, and another class or another number of players counts the fights again.
 */
const gauge = (page: Page) => page.locator('.leaf.r .fight-gauge');
/** The hit points the page gives its first foe. */
const foeHits = async (page: Page): Promise<number> =>
  Number(/хиты\s*(\d+)/i.exec(await page.locator('.leaf.r .hush').innerText())?.[1]);

test('a fight’s page says what the book counted, for four and for three', async ({ page }) => {
  const errors = await openBook(page);
  await tool(page, 'fight');
  await expect(gauge(page)).toHaveAttribute('data-kind', 'ordinary');
  await expect(gauge(page)).toContainText('Обычный бой.');
  await expect(gauge(page)).toContainText(/Расчёт для 4 героев 3-го уровня: около [34] раундов/);
  await expect(gauge(page)).toContainText('отнимет около трети хитов партии');

  // The foes are the edition's, with the count's numbers: more than the ten hit points written.
  await expect(page.locator('.leaf.r .hush')).toContainText('Смотритель причала');
  const hits = await foeHits(page);
  expect(hits).toBeGreaterThan(30);

  // Three players: the same fight counted for three.
  await tab(page, 'gather');
  await press(page, '[data-act="party"][data-size="3"]');
  await expect(page.locator('.gather [data-act="party"][data-size="3"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await tool(page, 'fight');
  await expect(gauge(page)).toContainText('Расчёт для 3 героев 3-го уровня');
  expect(await foeHits(page)).toBeLessThan(hits);

  // Laid out, the fight has those numbers, and the leader's slip a move beside the attacks.
  await press(page, '[data-act="g-war"]');
  await page.locator('.bk .tents button[aria-label^="Смотритель причала"]').click();
  await expect(slip(page).locator('.foe-moves li')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('the book’s last fight is the hard one, and says when the table is below its level', async ({
  page,
}) => {
  await openBook(page);
  await tool(page, 'fight');
  await page.locator('details[data-k="war-others"] summary').click();
  await seen(page, 'details[data-k="war-others"] [data-act="g-war-look"]').last().click();
  await expect(gauge(page)).toHaveAttribute('data-kind', 'final');
  await expect(gauge(page)).toContainText('Финальный бой книги: трудный.');
  await expect(gauge(page)).toContainText('отнимет больше половины хитов партии');
  await expect(gauge(page)).toContainText('Стол сейчас на 3-м уровне — бой будет тяжелее');

  // In the fight the leader's slip has its moves beside the attacks.
  await press(page, '[data-act="g-war"]');
  await figure(page, 'hostile').click();
  const moves = slip(page).locator('.foe-moves');
  await expect(moves.locator('li')).toHaveCount(2);
  await expect(moves).toContainText('Тяжёлый удар (перезарядка 5–6)');
  await expect(moves).toContainText('Собраться (один раз за бой)');
  // What it gives back is a fifth of the hit points the count gave, not of the edition's.
  const back = Number(/восстанавливает (\d+) хит/.exec(await moves.innerText())?.[1]);
  expect(back).toBeGreaterThan(20);
});

test('a class changed at the table counts the fights again', async ({ page }) => {
  await openBook(page);
  await tool(page, 'fight');
  await expect(gauge(page)).toContainText('Обычный бой.');
  await expect(gauge(page)).not.toContainText('Пересчитан');
  const before = await foeHits(page);

  // Финн, the book's Fighter, made a Wizard: the party strikes less hard.
  await tab(page, 'heroes');
  await press(page, '.leaf.l [data-act="g-hero"]:has-text("Финн")');
  await press(page, '.leaf.r [data-act="hero-class"]');
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Волшебник/ })
    .click();
  await expect(page.locator('.leaf.r .hero-page')).toContainText('Волшебник');
  await tool(page, 'fight');
  await expect(gauge(page)).toContainText('Пересчитан под героев за этим столом.');
  await expect(gauge(page)).toContainText(/Расчёт для 4 героев 3-го уровня/);
  expect(await foeHits(page)).not.toBe(before);
});

test('the page of a fight holds the numbers and the moves of every foe', async ({ page }) => {
  await openBook(page);
  await tool(page, 'fight');
  const foes = page.locator('.leaf.r .statblock');
  await expect(foes).toHaveCount(2);
  for (const foe of await foes.all()) {
    await expect(foe).toContainText(/КД\s*\d+/);
    await expect(foe).toContainText(/Хиты\s*\d+/i);
    await expect(foe).toContainText('к попаданию');
  }
  await expect(foes.filter({ hasText: 'Смотритель причала' }).locator('.foe-moves li')).toHaveCount(
    1,
  );
});
