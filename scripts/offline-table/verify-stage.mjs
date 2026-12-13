/* global document, innerWidth -- Offline browser checks. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { inspectLayouts } from './verify-layout.mjs';

const button = (dm, name) => dm.getByRole('button', { name, exact: true });
export const openTV = (dm) => dm.getByRole('button', { name: /^Экран стола/ }).click();

export async function showPlace(dm) {
  await openTV(dm);
  await dm.locator('[data-kind="place"]').click();
  await button(dm, 'Показать на ТВ').click();
  await button(dm, 'Закрыть').click();
}

export async function contents(dm) {
  if (await dm.getByRole('dialog').isVisible()) await button(dm, 'Закрыть').click();
  await button(dm, 'Главы').click();
  await button(dm, 'Оглавление').click();
}

export async function checkStage(dm) {
  await expect(dm.locator('#view')).toBeVisible();
  await expect(button(dm, 'Предыдущая сцена')).toBeDisabled();
  await expect(dm.locator('html')).toHaveClass(/still/);
  const { count, problems } = await dm.evaluate(inspectLayouts);
  assert.equal(count, 2460);
  assert.deepEqual(problems, []);
  await dm.keyboard.press('ArrowRight');
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  await dm.keyboard.press('b');
  await expect(dm.locator('.read-aloud')).not.toBeEmpty();
  await dm.keyboard.press('ArrowLeft');
  await expect(dm.locator('#panel-title')).toHaveText('Ваш стол на празднике');
  await dm.locator('[data-screen]').click();
  await dm.keyboard.press('Escape');
  await expect(dm.locator('.read-aloud')).not.toBeEmpty();
  await dm.keyboard.press('Escape');
  await button(dm, 'Главы').click();
  await expect(dm.getByRole('button', { name: /^Глава / })).toHaveCount(12);
  await dm.getByRole('button', { name: /Мост, который/ }).click();
  await button(dm, 'Атлас').click();
  await dm.locator('[data-action="place-orchard"]').click();
  await dm.locator('[data-action="chapter-2"]').click();
  await expect(dm.locator('h1')).toHaveText('Пикник среди недозрелых яблок');
  await button(dm, 'Журнал').click();
  const note = 'В саду <img src=x> остался ключ';
  await dm.locator('#note').fill(note);
  await dm.keyboard.press('ArrowLeft');
  await button(dm, 'Сохранить запись').click();
  await dm.keyboard.press('Escape');
  await dm.reload();
  await expect(dm.locator('h1')).toHaveText('Пикник среди недозрелых яблок');
  await button(dm, 'За ширмой').click();
  await expect(dm.getByLabel('Решение и последствия')).toHaveValue(note);
  await dm.keyboard.press('Escape');
  await contents(dm);
  await dm.locator('[data-scene-link]').first().click();
  await button(dm, 'Журнал').click();
  await expect(dm.locator('.journal')).toContainText(note);
  await expect(dm.locator('.journal img')).toHaveCount(0);
  await dm.keyboard.press('Escape');

  await dm.emulateMedia({ reducedMotion: 'no-preference' });
  await button(dm, 'Остановить движение').click();
  await expect(dm.locator('html')).toHaveClass(/still/);
  await dm.reload();
  await expect(button(dm, 'Включить движение')).toBeVisible();
  assert.equal(
    await dm.evaluate(() => localStorage.getItem('ltw:offline:lighthouse:1:still')),
    'true',
  );
  assert.ok(
    await dm.evaluate(
      () => !Object.keys(localStorage).some((key) => key.startsWith('ltw:motion-first:')),
    ),
  );
  await button(dm, 'Включить движение').click();
  await expect(dm.locator('html')).not.toHaveClass(/still/);
  await dm.emulateMedia({ reducedMotion: 'reduce' });
  await expect(dm.locator('html')).toHaveClass(/still/);
}

export async function checkPhone(dm) {
  await dm.keyboard.press('Escape');
  for (const [width, height] of [
    [320, 700],
    [390, 844],
  ]) {
    await dm.setViewportSize({ width, height });
    await expect(dm.locator('#view')).toBeVisible();
    await dm.locator('[data-action="mark"]').click();
    await expect(dm.locator('#notice')).toBeVisible();
    const notice = await dm.locator('#notice').boundingBox();
    const menu = await button(dm, 'Главы').boundingBox();
    assert.ok(notice.y + notice.height <= menu.y);
    await button(dm, 'За ширмой').click();
    const body = dm.locator('#page-body');
    await expect(body).toContainText('Как вести сцену');
    assert.ok(
      await body.evaluate((node) => {
        node.scrollTop = node.scrollHeight;
        return node.scrollTop > 0 && node.scrollWidth <= node.clientWidth + 1;
      }),
    );
    await dm.keyboard.press('Escape');
    await contents(dm);
    await expect(dm.locator('[data-scene-link]')).toHaveCount(36);
    await dm.locator('[data-scene-link]').first().click();
    assert.ok(await dm.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
}
