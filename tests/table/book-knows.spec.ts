import { expect, test } from '@playwright/test';

import { leafTo, sceneName, tableOf, toPage } from './evening-steps.ts';
import { openBook, press, seen, still, tab, tool } from './the-book.ts';

/**
 * The book shows what its pack says (offline Stages 1510, 1520): the evening's level with one press
 * to raise the table, the riddle with its hints, what the table takes away and when a rest fits, the
 * turns beside the main road (a refusal, a fight lost, an early discovery, the decision the story
 * leads to), every way a check can be made, and the fight on the scene that names it.
 */
// Several screens drawn by one machine: with less motion the table draws only what changes.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('an evening says its level, riddle, gains and rest; one press raises the table', async ({
  page,
}) => {
  const errors = await openBook(page);
  await toPage(page, 7, 'opening');
  const card = page.locator('.leaf.r .card');
  await expect(card).toContainText('Герои 4 уровня');
  await expect(card).toContainText('Этот вечер написан для 4 уровня, а герои на 3.');

  const riddle = page.locator('.riddle');
  await expect(riddle).toContainText('Загадка вечера');
  await page.locator('.leaf.r summary', { hasText: 'Загадка вечера' }).click();
  await expect(riddle.locator('details')).not.toHaveAttribute('open', '');
  await riddle.locator('summary').click();
  await expect(riddle.locator('.hints li')).toHaveCount(3);
  await expect(riddle).toContainText('Разгадка.');

  // The press raises the table's level; the book opens again and asks no more.
  await press(page, '[data-act="level"][data-to="4"]');
  await expect(page.locator('[data-act="level"][data-to="4"]')).toHaveCount(0);
  await expect(page.locator('.leaf.r')).not.toContainText('а герои на 3');
  await tab(page, 'heroes');
  await expect(page.locator('.level-row strong')).toHaveText('4');

  // The evening's ending: what the table takes away, and the rest.
  await toPage(page, 6, 'ending');
  await expect(page.locator('.evening-reward li')).toHaveCount(3);
  await expect(page.locator('.ending')).toContainText('Когда отдохнуть.');
  await expect(page.locator('.ending')).toContainText('до четвёртого уровня');
  expect(errors).toEqual([]);
});

test('an evening says how long it is by the book', async ({ page }) => {
  await openBook(page);
  await toPage(page, 7, 'opening');
  await expect(page.locator('.leaf.r .card')).toContainText('150–190 минут');
  await toPage(page, 11, 'opening');
  await expect(page.locator('.leaf.r .card')).toContainText(
    '180–240 минут с обязательными паузами',
  );
});

test('a fight stands on its scene with what follows a defeat; a check shows every way', async ({
  page,
}) => {
  const errors = await openBook(page);
  const tv = await tableOf(page);
  await toPage(page, 1, 'opening');
  // The refusal stands on the first evening's opening, closed until asked for.
  const refusal = page.locator('[data-fork="refusal"]');
  await expect(refusal).toContainText('Если герои откажутся от дела');
  await expect(refusal).not.toHaveAttribute('open', '');
  await refusal.locator('summary').click();
  await expect(refusal).toContainText('Следующий шаг стола.');
  await expect(refusal).toContainText('(Фонарная Гавань)');

  // The feast has no fight, nor has the scene after it.
  await toPage(page, 1, 1);
  await expect(sceneName(page)).toHaveText('Ваш стол на празднике');
  await expect(page.locator('.fights')).toHaveCount(0);
  await toPage(page, 1, 2);
  await expect(page.locator('.fights')).toHaveCount(0);

  // Two ways to make the check, each with its difficulty; the chosen one is called on the TV.
  await leafTo(page, '.st.k-roll');
  await page.locator('.st.k-roll .open').click();
  const ways = page.locator('.leaf.r [data-act="g-way"]');
  await expect(ways).toHaveCount(2);
  await expect(ways.nth(0)).toContainText('Мудрость (Внимательность)');
  await expect(ways.nth(1)).toHaveText(/^Интеллект \(Анализ\), Сл\s10$/);
  await ways.nth(1).click();
  await expect(page.locator('.leaf.r .tool')).toContainText('Сложность 10');
  await page.locator('.leaf.r [data-act="g-who"]').first().click();
  await press(page, '[data-act="g-ask"]');
  await expect(tv.locator('.tv-words .slip')).toContainText('Анализ');
  await expect(tv.locator('body')).not.toContainText(/Сл\s?\d|сложност/i);

  // The gate has the fight under each of its steps, with the book's words for a defeat.
  await toPage(page, 1, 3);
  await expect(sceneName(page)).toHaveText('Пристань и маленький выбор');
  await expect(page.locator('.fights')).toContainText('Бой: Смотрители причала');
  await tool(page, 'fight');
  await expect(page.locator('.leaf.r h2').first()).toHaveText('Смотрители причала');
  const defeat = page.locator('[data-fork="defeat"]');
  await expect(defeat).not.toHaveAttribute('open', '');
  await defeat.locator('summary').click();
  await expect(defeat).toContainText('Смотрители выталкивают нас на безопасную площадь');
  await expect(defeat).toContainText('Следующий шаг стола.');

  // The early discovery stands on the ending of the evening its clues are found by (the seventh);
  // the last evening's ending carries the book's decision.
  await toPage(page, 1, 'ending');
  await expect(page.locator('.close-evening')).toBeVisible();
  await expect(page.locator('[data-fork="discovery"]')).toHaveCount(0);
  await toPage(page, 7, 'ending');
  await expect(page.locator('[data-fork="discovery"]')).toContainText('Если стол сам сложит улики');
  await toPage(page, 12, 'ending');
  await expect(page.locator('[data-fork="decision"]')).toContainText(
    'Решение, к которому ведёт книга',
  );

  // The search finds a turn by its words.
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('выталкивают нас на безопасную площадь');
  const hit = page.locator('.find-results li').first();
  await expect(hit).toContainText('если герои проиграют бой');
  await hit.locator('.find-hit').click();
  await still(page);
  await expect(page.locator('.leaf.l .run')).toContainText('Вечер первый');
  await expect(seen(page, '.story')).toHaveCount(1);
  expect(errors).toEqual([]);
});
