import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { contents } from './verify-stage.mjs';

async function scene(dm, title, section) {
  await contents(dm);
  await dm.locator('#panel [data-scene-link]').filter({ hasText: title }).click();
  await dm.getByRole('button', { name: 'Читать сцену' }).click();
  await dm.locator(`[data-tab="${section}"]`).click();
}

async function checkDamage(page, sides, modifier) {
  await expect(page.locator('.throw-receipt .fine')).toHaveText(`d${sides} +${modifier}`, {
    timeout: 12000,
  });
  await expect(page.locator('.dice-stage')).toHaveAttribute('data-state', 'settled');
  const face = Number(await page.locator('.dice-stage').getAttribute('data-face'));
  assert.ok(face >= 1 && face <= sides);
  await expect(page.locator('[data-roll-result]')).toHaveAttribute(
    'data-total',
    String(face + modifier),
  );
  return face;
}

export async function checkMechanics(dm, player, tv) {
  await scene(dm, 'Два рассказа об одном шторме', 'guide');
  await dm.getByRole('button', { name: 'Проверка', exact: true }).click();
  await dm.getByRole('combobox', { name: 'Герой', exact: true }).selectOption('tess');
  await expect(dm.locator('#panel')).toContainText('d20 +6');
  await expect(dm.locator('#panel')).toContainText('Сл 12');
  await dm.getByRole('button', { name: 'Бросить', exact: true }).click();
  await expect(dm.locator('.throw-receipt .fine')).toHaveText('d20 +6');
  await expect(dm.locator('[data-roll-result]')).toHaveAttribute('data-total', /\d+/);
  const total = Number(await dm.locator('[data-roll-result]').getAttribute('data-total'));
  await expect(dm.locator('[data-verdict]')).toHaveText(
    `Сл 12 · ${total >= 12 ? 'Успех' : 'Неудача'}`,
  );
  await expect(tv.locator('#throw')).toBeHidden();
  await dm.locator('.end-throw').click();

  await scene(dm, 'Сначала сделать безопасно', 'guide');
  await dm.getByRole('button', { name: 'Проверка', exact: true }).click();
  await expect(dm.getByRole('button', { name: 'Бросить', exact: true })).toBeDisabled();
  await dm.getByRole('combobox', { name: 'Проверка', exact: true }).selectOption('str');
  await dm.getByRole('combobox', { name: 'Сложность', exact: true }).selectOption('15');
  await dm.getByLabel('Всем на ТВ').check();
  await dm.locator('[name=duration]').selectOption('15000');
  await dm.getByRole('button', { name: 'Бросить', exact: true }).click();
  await expect(dm.locator('[data-verdict]')).toContainText('Сл 15');
  await expect(tv.locator('[data-roll-result]')).toHaveAttribute('data-total', /\d+/);
  await expect(tv.locator('#throw')).not.toContainText('Сл 15');
  await tv.locator('[data-next-throw]').click();
  await dm.locator('.end-throw').click();

  // The scene's script and the master's sheets, in the words of the shelf's book.
  await scene(dm, 'Записать не ответ, а способ слушать', 'guide');
  await expect(dm.locator('#page-body .script > li').nth(1)).toContainText('Первый счёт');
  await dm.getByText('Листы мастера', { exact: true }).click();
  await dm.getByText('Минута: шесть счётов последней ночи', { exact: true }).click();
  await expect(dm.locator('.sheet-table').first().locator('tbody tr')).toHaveCount(6);
  await expect(dm.locator('.sheet-table').first()).toContainText('Библиотека');

  await player.locator('#choose-hero').click();
  await player.locator('[data-hero="tess"]').click();
  await player.getByText('Навыки', { exact: true }).click();
  await player.getByRole('button', { name: 'Анализ +6', exact: true }).click();
  await expect(player.locator('.throw-receipt .fine')).toHaveText('d20 +6');
  await player.locator('.end-throw').click();
  await player.getByText('Оружие', { exact: true }).click();
  await player.getByRole('button', { name: 'Атака · Рапира · d20 +5', exact: true }).click();
  await expect(player.getByLabel('d20', { exact: true })).toBeChecked();
  await expect(player.getByLabel('Модификатор')).toHaveValue('5');
  await player.locator('[data-dismiss]').click();
  await player.getByRole('button', { name: 'Урон · Рапира · d8 +3', exact: true }).click();
  await expect(player.getByLabel('d8', { exact: true })).toBeChecked();
  await expect(player.getByLabel('Модификатор')).toHaveValue('3');
  await player.getByRole('button', { name: 'Бросить', exact: true }).click();
  await checkDamage(player, 8, 3);
  await player.locator('.end-throw').click();

  await scene(dm, 'Пристань и маленький выбор', 'guide');
  await expect(
    dm.getByText('Подписать билет «сегодня» своим именем', { exact: true }),
  ).toBeVisible();
  const peaceful = 'Показали часы смотрителям и отплыли вовремя.';
  await dm.getByLabel('Решение и последствия').fill(peaceful);
  await dm.getByRole('button', { name: 'Сохранить запись' }).click();
  await scene(dm, 'Три открытки из будущего', 'materials');
  await expect(dm.getByText(peaceful, { exact: true })).toBeVisible();
  await expect(tv.locator('.frame-place')).toBeVisible();
  await scene(dm, 'Пристань и маленький выбор', 'guide');
  await dm.getByText('Если встреча проиграна', { exact: true }).click();
  await expect(dm.locator('#page-body')).toContainText('На совет они уже не придут.');
  await dm.getByText('Возможная схватка', { exact: true }).click();
  await dm.getByRole('button', { name: /Урон.*Смотритель причала/i }).click();
  await expect(dm.getByLabel('d4', { exact: true })).toBeChecked();
  await expect(dm.getByLabel('Модификатор')).toHaveValue('1');
  await dm.getByLabel('Всем на ТВ').check();
  await dm.locator('[name=duration]').selectOption('15000');
  await dm.getByRole('button', { name: 'Бросить', exact: true }).click();
  const face = await checkDamage(dm, 4, 1);
  assert.equal(await checkDamage(tv, 4, 1), face);
  await tv.locator('[data-next-throw]').click();
  await dm.locator('.end-throw').click();

  await expect(dm.locator('[data-tab="guide"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(dm.getByRole('button', { name: /Урон.*Смотритель причала/i })).toBeVisible();
  const decision = 'Пропустили рейс. Следующий капитан принял наблюдения.';
  await dm.getByLabel('Решение и последствия').fill(decision);
  await dm.getByRole('button', { name: 'Сохранить запись' }).click();
  await dm.reload();
  await scene(dm, 'Три открытки из будущего', 'materials');
  await expect(dm.getByText(decision, { exact: true })).toBeVisible();
  await expect(dm.getByText(peaceful, { exact: true })).toHaveCount(0);
  assert.ok(!(await tv.locator('body').textContent()).includes(decision));
}
