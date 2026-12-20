import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stage 1700: the four casting classes a book seldom gives — the Bard, the Druid, the
 * Sorcerer and the Warlock — each on a card at the table, made so by the DM's choice (offline
 * Stage 1680), with what its card counts and spends.
 */
async function cardAs(page: Page, hero: string, build: string): Promise<void> {
  await page.goto('/#start');
  await page.evaluate(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
    },
    { key: `ltw-table:heroclass:lighthouse:${hero}`, value: build },
  );
  await page.goto(`/#player-lighthouse-${hero}`);
}

const left = (page: Page, feature: string) =>
  page.locator(`[data-feature="${feature}"] small b`).first();

test('a Bard inspires by the die of the level, and Cutting Words spends an inspiration', async ({
  page,
}) => {
  await cardAs(page, 'finn', 'bard-minstrel');
  await expect(page.locator('.hero-name-plate')).toContainText('Бард, 3 уровень · Коллегия знаний');
  await expect(left(page, 'bardic-inspiration')).toHaveText('осталось 3 из 3');
  await expect(page.locator('[data-feature="jack-of-all-trades"]')).toContainText('+1');
  await page.getByRole('button', { name: 'Острое словцо: 1к6' }).click();
  await expect(page.locator('.throw-receipt')).toContainText('к6');
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(left(page, 'bardic-inspiration')).toHaveText('осталось 2 из 3');
  await expect(page.locator('.spell-book [data-spell="vicious-mockery"]')).toContainText(
    'Спасбросок: Мудрость',
  );
});

test('a Druid’s Land’s Aid spends a Wild Shape, and a Short Rest gives one back', async ({
  page,
}) => {
  await cardAs(page, 'asya', 'druid-keeper');
  await expect(page.locator('.hero-name-plate')).toContainText('Друид, 3 уровень · Круг земли');
  await expect(left(page, 'wild-shape')).toHaveText('осталось 2 из 2');
  await page.getByRole('button', { name: 'Помощь земли: 2к6' }).click();
  await page.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(left(page, 'wild-shape')).toHaveText('осталось 1 из 2');
  await page.getByRole('button', { name: 'Короткий отдых' }).click();
  await page.getByRole('button', { name: 'Отдых окончен' }).click();
  await expect(left(page, 'wild-shape')).toHaveText('осталось 2 из 2');
  await expect(page.locator('.spell-book [data-spell="moonbeam"]')).toContainText('Урон 2к10');
});

test('a Sorcerer has the Innate Sorcery and the dragon’s spells', async ({ page }) => {
  await cardAs(page, 'tess', 'sorcerer-flame');
  await expect(page.locator('.hero-name-plate')).toContainText(
    'Чародей, 3 уровень · Драконье чародейство',
  );
  await expect(left(page, 'innate-sorcery')).toHaveText('осталось 2 из 2');
  await expect(page.locator('.spell-book [data-spell="chromatic-orb"]')).toContainText('Урон 3к8');
  await expect(page.locator('[data-feature="draconic-resilience"]')).toContainText('Хитов на 3');
});

test('a Warlock blasts beam by beam, and a Short Rest gives the pact’s slots back', async ({
  page,
}) => {
  await cardAs(page, 'mika', 'warlock-hexer');
  await expect(page.locator('.hero-name-plate')).toContainText(
    'Колдун, 3 уровень · Покровитель-исчадие',
  );
  await expect(page.locator('.spell-book [data-spell="eldritch-blast"]')).toContainText(
    'Урон 1к10+3 · каждый луч',
  );
  const slot = page.locator('.spell-book .slot[data-level="1"]').first();
  await slot.click();
  await expect(slot).toHaveClass(/is-spent/);
  await page.getByRole('button', { name: 'Короткий отдых' }).click();
  await expect(page.locator('.player-sheet')).toContainText('вернутся: ячейки договора');
  await page.getByRole('button', { name: 'Отдых окончен' }).click();
  await expect(page.locator('.spell-book .slot.is-spent')).toHaveCount(0);
});
