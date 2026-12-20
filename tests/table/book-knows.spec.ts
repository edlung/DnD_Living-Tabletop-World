import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stage 1520: the book shows what its pack already says — the evening's length and level
 * by the book with one press to raise the table, the puzzle with hints, what the table gains and
 * when a rest fits, the turns beside the main road (a refusal, a fight lost, an early discovery,
 * the decision the book leads to), and every way a scene's check can be made. Stage 1510: the
 * fight stands on the scene that names it.
 */
const openEvening = async (page: Page, name: string) => {
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: name }).click();
  await expect(page.locator('.dm .chapter-title')).toBeVisible();
};

test('an evening says its length, level, puzzle, gains and rest; one press raises the table', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  const dm = page.locator('.dm');
  await openEvening(page, 'Вечер седьмой');
  await expect(dm.locator('.evening-facts')).toContainText('Вечер по книге: 150–190 минут');
  await expect(dm.locator('.evening-facts')).toContainText('Уровень героев по книге: 4');
  await expect(dm.locator('.level-hint')).toContainText('стол сейчас на 3-м');

  const puzzle = dm.locator('.puzzle-card');
  await expect(puzzle).toContainText('Загадка вечера');
  await expect(puzzle.locator('details')).not.toHaveAttribute('open', '');
  await puzzle.locator('summary').click();
  await expect(puzzle.locator('.hints li')).toHaveCount(3);
  await expect(puzzle).toContainText('Разгадка.');

  // The press raises the table's level; the book opens again and asks no more.
  await dm.getByRole('button', { name: 'Поднять уровень стола до 4' }).click();
  await expect(page.locator('.dm .level-hint')).toHaveCount(0);
  await page.locator('.bookmarks [data-act="part"]', { hasText: 'Начало' }).click();
  await expect(page.locator('.dm .level-step b')).toHaveText('4');

  // The evening's ending: what the table gains, and the rest.
  await openEvening(page, 'Вечер шестой');
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  await expect(page.locator('.dm .evening-reward li')).toHaveCount(3);
  await expect(page.locator('.dm .evening-rest')).toContainText('уровень 4');
});

test('a fight stands on its scene with what follows a defeat; a check shows every way', async ({
  page,
  context,
}) => {
  const tv = await context.newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.tv .tv-stage > *')).toBeVisible();

  await page.goto('/#dm-lighthouse');
  const dm = page.locator('.dm');
  await openEvening(page, 'Вечер первый');
  // The refusal stands on the first evening's opening, closed until asked for.
  const refusal = dm.locator('[data-fork="refusal"]');
  await expect(refusal).toContainText('Если герои откажутся от дела');
  await refusal.locator('summary').click();
  await expect(refusal).toContainText('Следующий шаг стола.');
  await expect(refusal).toContainText('(Фонарная Гавань)');

  // The feast has no fight; the gate has it, with the book's words for a defeat.
  await dm.locator('.scene-list button').first().click();
  await expect(dm.locator('.scene-title')).toHaveText('Ваш стол на празднике');
  await expect(dm.locator('.fight-card')).toHaveCount(0);
  await page.locator('.dm [data-act="next"]').click();
  await expect(dm.locator('.scene-title')).toHaveText('Три одинаковых звона');

  // Two ways to make the check, each with its difficulty; a press calls that roll on the TV.
  const ways = dm.locator('.check-card .check-way');
  await expect(ways).toHaveCount(2);
  await expect(ways.nth(0)).toContainText('Мудрость (Внимательность)');
  await expect(ways.nth(1)).toContainText('Интеллект (Анализ)');
  await expect(ways.nth(1).locator('.dc')).toHaveText(/Сл\s10/);
  await ways.nth(1).click();
  await expect(tv.locator('.tv-call')).toContainText('Интеллект (Анализ)');

  await page.locator('.dm [data-act="next"]').click();
  await expect(dm.locator('.scene-title')).toHaveText('Пристань и маленький выбор');
  const fight = dm.locator('.fight-card');
  await expect(fight).toContainText('Бой: Смотрители причала');
  const defeat = fight.locator('[data-fork="defeat"]');
  await defeat.locator('summary').click();
  await expect(defeat).toContainText('Смотрители выталкивают нас на безопасную площадь');
  await expect(defeat).toContainText('Следующий шаг стола.');

  // The early discovery stands on the ending of the evening its clues are found by (the fourth);
  // the last evening's ending carries the book's decision.
  await page.locator('.dm [data-act="next"]').click();
  await expect(dm.locator('[data-fork="discovery"]')).toHaveCount(0);
  await openEvening(page, 'Вечер четвёртый');
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  await expect(dm.locator('[data-fork="discovery"]')).toContainText('Если стол сам сложит улики');
  await openEvening(page, 'Вечер двенадцатый');
  await page.locator('.dm .scene-list button').last().click();
  await page.locator('.dm [data-act="next"]').click();
  await expect(dm.locator('[data-fork="decision"]')).toContainText(
    'Решение, к которому ведёт книга',
  );

  // The search finds a turn by its words and opens its page.
  await page.locator('.bookmarks [data-act="search"]').click();
  await page.locator('.find-slip input').fill('выталкивают нас на безопасную площадь');
  await expect(page.locator('.find-results li').first()).toContainText('если герои проиграют бой');
});
