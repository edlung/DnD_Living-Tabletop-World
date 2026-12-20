import { expect, test } from '@playwright/test';

/**
 * A scene as a script (ADR 0110, owner 2026-12-06): numbered steps in the order of play; a
 * person comes in with a look read aloud, a voice and a first line; a step's number marks it
 * played, a played step folds, the next is the one the table is on, and the book opens there
 * again after a reload; the last step turns to the next scene.
 */
test('a scene is played step by step, and the book remembers the step the table is on', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  const dm = page.locator('.dm');
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.dm .page.left button', { hasText: 'Вечер первый' }).click();
  await expect(dm.locator('.chapter-title')).toBeVisible();
  // The opening's own script: Shpul's talk and the step that leads to the first scene.
  await expect(dm.locator('.script .step.is-talk')).toContainText('Если спросят');
  await expect(dm.locator('.script .step.is-end')).toContainText('Конец вступления');

  await dm.locator('.scene-list button').nth(1).click();
  await expect(dm.locator('.scene-title')).toHaveText('Три одинаковых звона');
  const steps = dm.locator('.script > li.step');
  await expect(steps).toHaveCount(10);
  await expect(steps.first()).toContainText('Прочтите вслух');
  const baker = steps.nth(3);
  await expect(baker).toContainText('Пекарь');
  await expect(baker).toContainText('по ситуации');
  await expect(baker.locator('.say').first()).toContainText('Я третий раз выношу последний пирог');
  await expect(dm.locator('.script details.other')).toHaveCount(2);

  // Three steps played: they fold, the fourth is the one the table is on.
  for (const n of [1, 2, 3])
    await dm.getByRole('button', { name: `Шаг ${n}: отметить сыгранным` }).click();
  await expect(dm.locator('.script > li.step.is-done')).toHaveCount(3);
  await expect(dm.locator('.script > li.step.is-done .step-body').first()).toBeHidden();
  await expect(dm.locator('.script > li.step.is-now')).toHaveAttribute('data-n', '3');

  await page.reload();
  await expect(dm.locator('.scene-title')).toHaveText('Три одинаковых звона');
  await expect(dm.locator('.script > li.step.is-done')).toHaveCount(3);
  await expect(dm.locator('.script > li.step.is-now')).toBeInViewport();

  // A press on a played step's mark gives it back.
  await dm.getByRole('button', { name: 'Шаг 2: сыгран, вернуть' }).click();
  await expect(dm.locator('.script > li.step.is-done')).toHaveCount(2);
  await expect(dm.locator('.script > li.step.is-now')).toHaveAttribute('data-n', '1');

  // The scene's end turns to the next scene.
  await dm.locator('.step-next').click();
  await expect(dm.locator('.scene-title')).toHaveText('Пристань и маленький выбор');
});
