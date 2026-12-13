/* global document, MutationObserver -- Playwright evaluates browser callbacks in the page. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect } from '@playwright/test';
import { contents, openTV, showPlace } from './verify-stage.mjs';

export async function snapshot(page, name, fullPage = false) {
  const arg = process.argv.indexOf('--previews');
  if (arg < 0) return;
  const directory = process.argv[arg + 1];
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: join(directory, name + '.png'), fullPage });
}

export async function checkPages(dm) {
  const titles = new Set();
  await dm.getByRole('button', { name: 'Читать сцену' }).click();
  const reader = dm.getByRole('dialog');
  for (let i = 0; i < 36; i++) {
    titles.add(await dm.locator('#panel-title').textContent());
    await expect(dm.locator('h1')).toHaveText(await dm.locator('#panel-title').textContent());
    await expect(dm.locator('.read-aloud')).not.toBeEmpty();
    await reader.getByRole('button', { name: 'За ширмой', exact: true }).click();
    await expect(dm.locator('#page-body')).toContainText('Как вести сцену');
    await reader.getByRole('button', { name: 'Материалы', exact: true }).click();
    await expect(dm.locator('.person').first()).toBeVisible();
    assert.ok(
      await dm
        .locator('.person img')
        .first()
        .evaluate(async (img) => {
          await img.decode();
          return img.naturalWidth > 0;
        }),
    );
    await expect(dm.locator('#page-body')).not.toContainText('undefined');
    if (i !== 35) await reader.getByRole('button', { name: 'Следующая сцена' }).click();
  }
  assert.equal(titles.size, 36);
  await expect(dm.locator('summary').filter({ hasText: 'Варианты финала кампании' })).toBeVisible();
  await contents(dm);
  await dm.locator('[data-scene-link]').first().click();
}

async function resumeEncounters(dm, tv) {
  const dialog = dm.getByRole('dialog');
  const choose = (key) => dialog.locator('[data-kind="' + key + '"]').click();
  const show = () => dialog.locator('[data-project]').click();
  const active = tv.locator('.battle-token.active img');
  const caption = tv.locator('.battle-caption');
  const positions = () =>
    tv
      .locator('.battle-token')
      .evaluateAll((tokens) =>
        tokens.map((token) => [token.title, token.style.left, token.style.top]),
      );
  const before = await positions();
  const first = await dialog.locator('#cast-select select').inputValue();
  await choose('map');
  await show();
  await expect(tv.locator('.frame-map')).toBeVisible();
  await dm.reload();
  await openTV(dm);
  await choose('battle');
  await expect(dialog.locator('.battle-caption')).toContainText('Раунд 2');
  await expect(tv.locator('.frame-map')).toBeVisible();
  await show();
  await expect(caption).toContainText('Раунд 2');
  await expect(active).toHaveAttribute('alt', 'Тэс Быстрый Стежок');
  assert.deepEqual(await positions(), before);
  await dialog.locator('#cast-select select').selectOption({ index: 1 });
  await show();
  await expect(caption).toContainText('Раунд 1');
  await dialog.locator('[data-turn]').click();
  await dialog.locator('[data-idle]').click();
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await dialog.locator('#cast-select select').selectOption(first);
  await show();
  await expect(caption).toContainText('Раунд 2');
  dm.once('dialog', (prompt) => prompt.dismiss());
  await dialog.locator('[data-restart]').click();
  await expect(active).toHaveAttribute('alt', 'Тэс Быстрый Стежок');
  dm.once('dialog', (prompt) => prompt.accept());
  await dialog.locator('[data-restart]').click();
  await expect(caption).toContainText('Раунд 1');
  await expect(active).toHaveAttribute('alt', 'Финн Меднолист');
  await dialog.locator('#cast-select select').selectOption({ index: 1 });
  await show();
  await expect(active).toHaveAttribute('alt', 'Тэс Быстрый Стежок');
}

export async function checkFrames(dm, tv) {
  await openTV(dm);
  const dialog = dm.getByRole('dialog');
  for (const [kind, selector] of [
    ['map', '.frame-map'],
    ['battle', '.battle-view'],
    ['portrait', '.frame-portrait'],
    ['event', '.frame-event'],
  ]) {
    await dialog.locator(`[data-kind="${kind}"]`).click();
    await expect(dialog.locator(selector)).toBeVisible();
    if (kind === 'event') await dialog.locator('select').selectOption({ index: 1 });
    await dialog.getByRole('button', { name: 'Показать на ТВ' }).click();
    await expect(tv.locator(selector)).toBeVisible();
    if (kind === 'battle') {
      await expect(tv.locator('.battle-token.active img')).toHaveAttribute('alt', 'Финн Меднолист');
      await dialog.getByRole('button', { name: 'Следующий ход' }).click();
      await expect(tv.locator('.battle-token.active img')).toHaveAttribute(
        'alt',
        'Тэс Быстрый Стежок',
      );
      const count = await tv.locator('.battle-token').count();
      for (let i = 0; i < count; i++) await dialog.locator('[data-turn]').click();
      await expect(tv.locator('.battle-caption')).toContainText('Раунд 2');
      await resumeEncounters(dm, tv);
      assert.ok(
        await tv.locator('#frame').evaluate((f) => !f.innerText.includes('Только если игроки')),
      );
    }
    if (kind === 'portrait')
      await expect(tv.locator('#frame')).toContainText('Капитан Руна Чайная');
    if (kind === 'event') await expect(tv.locator('#frame')).toContainText('Дорогие друзья');
  }
  await dialog.getByRole('button', { name: 'Скрыть показ' }).click();
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await showPlace(dm);
  await expect(tv.locator('.frame-place')).toBeVisible();
  await tv.bringToFront();
  await tv.getByRole('button', { name: 'Во весь экран' }).focus();
  await tv.getByRole('button', { name: 'Во весь экран' }).click();
  await expect
    .poll(() =>
      tv.evaluate(() => Boolean(document.fullscreenElement || document.webkitFullscreenElement)),
    )
    .toBe(true);
  await tv.evaluate(() =>
    document.fullscreenElement ? document.exitFullscreen() : document.webkitExitFullscreen(),
  );
}

export async function checkMotion(dm, tv) {
  for (const page of [dm, tv]) await page.emulateMedia({ reducedMotion: 'no-preference' });
  await dm.getByRole('button', { name: 'Кубики', exact: true }).click();
  await dm.getByLabel('2d6', { exact: true }).check();
  await dm.getByLabel('Модификатор').fill('-2');
  await dm.getByLabel('Всем на ТВ').check();
  // Install before submit: a complete throw can fit between two browser polls on a busy machine.
  await tv.locator('#throw').evaluate((host) => {
    delete host.dataset.sawRolling;
    const observer = new MutationObserver(() => {
      if (!host.hidden && host.querySelector('.dice-stage[data-state="rolling"]')) {
        host.dataset.sawRolling = 'true';
        observer.disconnect();
      }
    });
    observer.observe(host, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-state'],
    });
  });
  await dm.getByRole('button', { name: 'Бросить', exact: true }).click();
  await expect(tv.locator('#throw')).toHaveAttribute('data-saw-rolling', 'true', {
    timeout: 15000,
  });
  await expect(tv.locator('.frame-place img')).toBeVisible();
  await expect(tv.locator('#throw')).toHaveCSS('background-image', /gradient/);
  await snapshot(tv, 'tv-roll');
  await expect(dm.locator('[data-roll-result]')).toHaveAttribute('data-total', /\d+/, {
    timeout: 15000,
  });
  const faces = (page) =>
    page.locator('.dice-stage').evaluateAll((ss) => ss.map((s) => Number(s.dataset.face)));
  const dmFaces = await faces(dm);
  assert.equal(dmFaces.length, 2);
  assert.ok(dmFaces.every((face) => face >= 1 && face <= 6));
  await expect(tv.locator('[data-roll-result]')).toHaveAttribute(
    'data-total',
    String(dmFaces[0] + dmFaces[1] - 2),
    { timeout: 15000 },
  );
  assert.deepEqual(await faces(tv), dmFaces);
  await dm.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(tv.locator('#throw')).toBeHidden({ timeout: 12000 });
  await expect(tv.locator('.frame-place')).toBeVisible();
  for (const page of [dm, tv]) await page.emulateMedia({ reducedMotion: 'reduce' });
}
