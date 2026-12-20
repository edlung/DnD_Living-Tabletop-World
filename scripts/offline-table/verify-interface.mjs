/* global window, document -- Callbacks run inside disposable file-based pages. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { contents } from './verify-stage.mjs';

const phone = { width: 390, height: 844 };
const landscape = { width: 844, height: 390 };
const close = (p) => p.locator('[data-dismiss]').click();
const action = (p, id) => p.locator('[data-action="' + id + '"]').click();
const jump = async (p, index) => {
  await contents(p);
  await p.locator('[data-scene-link="' + index + '"]').click();
};

async function reading(dm, chromium) {
  await expect(dm.locator('#controls button:visible').first()).toHaveAttribute(
    'data-action',
    'story',
  );
  if (chromium) {
    await dm.keyboard.press('Tab');
    await expect(dm.locator('[data-action="story"]')).toBeFocused();
  }
  await dm.locator('[data-action="scene-1"]').hover();
  await expect(dm.locator('#hint')).toBeVisible();
  const hint = await dm.locator('#hint').boundingBox();
  const story = await dm.locator('[data-action="story"]').boundingBox();
  assert.ok(hint.y + hint.height <= story.y || hint.y >= story.y + story.height);
  await action(dm, 'mark');
  await action(dm, 'next');
  await action(dm, 'chapters');
  await action(dm, 'chapter-0');
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  await dm.reload();
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  await contents(dm);
  await expect(dm.locator('[data-shortcut="1"]')).toContainText('Продолжить');
  const bookmark = dm.locator('[data-shortcut="0"]').first();
  await expect(bookmark).toContainText('К закладке');
  await bookmark.click();
  await expect(dm.locator('h1')).toHaveText('Ваш стол на празднике');
  await action(dm, 'next');
  await action(dm, 'atlas');
  await expect(dm.locator('[data-action="cast-map"]')).toBeVisible();
  await action(dm, 'locations');
  await expect(dm.locator('.locations section')).toHaveCount(10);
  await expect(dm.locator('[data-location]')).toHaveCount(12);
  await dm.locator('[data-location="8"]').click();
  await expect(dm.locator('h1')).toHaveText('Что вернулось с вами');
  if (chromium) {
    await dm.emulateMedia({ forcedColors: 'active' });
    await action(dm, 'chapters');
    await expect(dm.locator('.contrast-chapters button:visible')).toHaveCount(12);
    await expect(dm.locator('.contrast-chapters')).toContainText('Вечер, который');
    await expect(dm.locator('.contrast-chapters')).toContainText('Закладка');
    await action(dm, 'close');
    await dm.emulateMedia({ forcedColors: 'none' });
  }
  await jump(dm, 1);
  await action(dm, 'story');
  await expect(dm.locator('.private-rule')).toContainText('Только мастеру');
  await dm.locator('[data-tab="materials"]').click();
  const puzzle = dm
    .locator('details')
    .filter({ has: dm.locator('summary').filter({ hasText: 'Загадка и подсказки' }) });
  await puzzle.locator('summary').first().click();
  await puzzle.locator('summary').filter({ hasText: 'Подсказка 1' }).click();
  await expect(puzzle.locator('details[open]')).toHaveCount(1);
  await dm.locator('.material-tools button').click();
  await expect(dm.locator('details[open]')).toHaveCount(0);
  await close(dm);
}
async function edit(dm) {
  await action(dm, 'guide');
  await dm.locator('[data-note]').click();
  const note = dm.locator('textarea');
  const long = 'а'.repeat(3999);
  await note.fill(long);
  await expect(dm.locator('.note-count')).toHaveText('Осталось 1');
  await note.press('End');
  await note.press('b');
  await expect(dm.locator('.note-count')).toHaveText('Осталось 0');
  const before = await note.inputValue();
  assert.equal(before.length, 4000);
  for (const [size, caret] of [
    [landscape, 4000],
    [phone, 0],
    [landscape, 0],
    [phone, 4000],
  ]) {
    await note.evaluate((n, i) => n.setSelectionRange(i, i), caret);
    await dm.setViewportSize(size);
    await expect(note).toBeFocused();
    await expect(note).toHaveValue(before);
    await expect
      .poll(() =>
        note.evaluate((n) => {
          const field = n.getBoundingClientRect();
          const area = n.closest('#page-body').getBoundingClientRect();
          return field.y >= area.y - 1 && field.bottom <= area.bottom + 1;
        }),
      )
      .toBe(true);
    await expect(note).toHaveJSProperty('selectionStart', caret);
  }
  const unload = () =>
    dm.evaluate(() => window.dispatchEvent(new window.Event('beforeunload', { cancelable: true })));
  assert.equal(await unload(), false);
  const paste = await note.evaluate((n) => {
    const event = new window.Event('paste', { cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'Z' } });
    return n.dispatchEvent(event);
  });
  assert.equal(paste, false);
  await expect(dm.locator('.save-status')).toContainText('не вставлен');
  await note.fill('');
  assert.equal(await unload(), true);
  await expect(dm.locator('[data-tab="guide"]')).toHaveAttribute('data-draft', 'false');
  await close(dm);
  await action(dm, 'journal');
  await dm.locator('[data-backup]').click();
  const written = dm.waitForEvent('download');
  await dm.locator('[data-export]').click();
  await written;
  await dm.locator('[data-return]').click();
  await note.fill('Группа вернулась к маяку.');
  await dm.locator('.journal [type="submit"]').click();
  await expect(dm.locator('.save-status')).toHaveText('Запись сохранена');
  await note.fill('');
  await close(dm);
  await jump(dm, 35);
  await action(dm, 'story');
  await dm.locator('[data-tab="materials"]').click();
  await expect(dm.locator('#page-body')).toContainText('Группа вернулась к маяку.');
  await dm.locator('[data-open-journal]').click();
  await expect(dm.locator('.journal')).toContainText('Ожидает удаления');
  await dm.locator('[data-backup]').click();
  await expect(dm.locator('[data-pending] button')).toContainText('Три одинаковых звона');
  await expect(dm.locator('[data-export]')).toBeDisabled();
  await expect(dm.locator('[data-import]')).toBeDisabled();
  await expect(dm.locator('[data-backup-status]')).toContainText('отмените');
  await dm.locator('[data-pending] button').click();
  await expect(note).toHaveValue('');
  await dm.locator('[data-revert]').click();
  await expect(note).toHaveValue('Группа вернулась к маяку.');
  await close(dm);
}
async function display(dm) {
  await jump(dm, 24);
  await action(dm, 'cast');
  await dm.locator('[data-kind="event"]').click();
  await dm.locator('#cast-select select').selectOption('plans');
  await dm.locator('[data-full-card] summary').click();
  await expect(dm.locator('[data-full-card] h3')).toHaveText('Три предложения для совета');
  await expect(dm.locator('[data-full-card] p')).toHaveText(
    await dm.locator('.frame-event p').textContent(),
  );
  await expect(dm.locator('[data-now]')).toHaveText('ТВ закрыт');
  await dm.locator('[data-kind="battle"]').click();
  await dm.locator('#cast-select select').selectOption('dock-keepers');
  const ready = dm.waitForEvent('popup');
  await dm.locator('[data-project]').click();
  const tv = await ready;
  await expect(tv.locator('.battle-view')).toBeVisible();
  await dm.locator('[data-turn]').click();
  const actor = 'Тэс Быстрый Стежок';
  await expect(tv.locator('.battle-caption')).toContainText(actor);
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [390, 844],
  ]) {
    await tv.setViewportSize({ width, height });
    await tv.mouse.move(30, 50);
    await tv.locator('#fullscreen').focus();
    await expect
      .poll(() =>
        tv.evaluate(() => {
          const box = (s) => document.querySelector(s).getBoundingClientRect();
          const end = box('.battle-field').bottom;
          return (
            Math.max(end, box('.battle-caption').bottom) <=
            Math.min(box('#fullscreen').top, box('.motion-choice').top)
          );
        }),
      )
      .toBe(true);
  }
  await dm.locator('[data-kind="map"]').click();
  await expect(dm.locator('[data-next-frame]')).toContainText('Архипелаг');
  await expect(dm.locator('[data-now]')).toContainText(actor);
  await close(dm);
  await action(dm, 'cast');
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [390, 844],
  ]) {
    await dm.setViewportSize({ width, height });
    await expect(dm.locator('[data-now]')).toContainText(actor);
    await expect(dm.locator('[data-now]')).toBeInViewport({ ratio: 0.99 });
  }
  await dm.locator('[data-live-battle]').click();
  await expect(dm.locator('[data-turn]')).toBeVisible();
  await expect(tv.locator('.battle-caption')).toContainText(actor);
  await dm.locator('[data-idle]').click();
  await expect(tv.locator('.frame-idle')).toContainText('Подключено');
  await tv.close();
  await close(dm);
  for (const viewport of [phone, { width: 320, height: 480 }, { width: 568, height: 320 }]) {
    await dm.setViewportSize(viewport);
    const preview = await dm.evaluate(() => {
      const seen = new Set(),
        problems = [];
      for (const f of window.Lantern.thumbs) {
        for (const key of f.chapter.handouts) {
          if (seen.has(key)) continue;
          seen.add(key);
          window.TableProjector.controls(
            f.chapter,
            f.page,
            f.moment,
            'event',
            key.replace('handout-', ''),
          );
          const button = document.querySelector('[data-project]').getBoundingClientRect();
          const toggle = document.querySelector('[data-full-card] summary').getBoundingClientRect();
          if (toggle.bottom > button.top + 1 || button.bottom > window.innerHeight + 1)
            problems.push(key + ' actions');
          const text = document.querySelector('#cast-preview .frame-caption');
          const box = text.getBoundingClientRect();
          const top = text.querySelector('h1').getBoundingClientRect().top;
          const line = text.querySelector('p').getBoundingClientRect().top;
          if (
            top < box.top - 1 ||
            line + 14 > box.bottom ||
            text.scrollTop !== 0 ||
            text.tabIndex !== 0
          )
            problems.push(key);
        }
      }
      return { count: seen.size, problems };
    });
    assert.deepEqual(preview, { count: 17, problems: [] });
    await close(dm);
  }
}
async function playerChecks(player) {
  await expect(player.locator('[data-first-hero]')).toBeVisible();
  for (const key of ['1', '-1']) {
    const box = await player.locator('[data-hp="' + key + '"]').boundingBox();
    assert.ok(box.height >= 44 && box.width >= 44 && box.y + box.height <= 480);
  }
  await player.locator('[data-first-hero]').click();
  await player.locator('[data-hero="tess"]').click();
  await player.reload();
  await expect(player.locator('[data-first-hero]')).toHaveCount(0);
  await expect(player.locator('h1')).toContainText('Тэс');
  await player.locator('[data-sheet-dice]').click();
  await player.getByLabel('2d6', { exact: true }).check();
  const mod = player.getByLabel('Модификатор');
  await mod.fill('21');
  await player.locator('#roll-form [type="submit"]').click();
  await expect(mod).toBeFocused();
  await mod.fill('-2');
  await expect(player.locator('#die-range')).toContainText('от 0 до 10');
  await player.getByLabel('Всем на ТВ').check();
  await player.evaluate(() => {
    window.open = () => null;
  });
  await player.locator('#roll-form [type="submit"]').click();
  await expect(player.locator('[data-roll-error]')).toContainText('всплывающие окна');
  await expect(player.locator('.panel-feedback')).toBeEmpty();
  await expect(player.locator('#throw')).toBeHidden();
  await player.getByLabel('Только я').check();
  await player.locator('#roll-form [type="submit"]').click();
  await expect(player.locator('[data-roll-route]')).toHaveText('Только я');
}

export async function checkInterface(browser, entry, sheet) {
  const ctx = await browser.newContext({ offline: true, reducedMotion: 'reduce', viewport: phone });
  ctx.setDefaultTimeout(8000);
  const errors = [];
  ctx.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)));
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    await expect(dm.locator('[data-action="motion"]')).toHaveAccessibleName(
      'Движение отключено системой',
    );
    await reading(dm, browser.browserType().name() === 'chromium');
    await edit(dm);
    await display(dm);
    const direct = await ctx.newPage();
    await direct.goto(new URL('tv.html', sheet).href);
    await expect(direct.locator('.frame-idle')).toContainText('Ожидание подключения');
    const player = await ctx.newPage();
    await player.setViewportSize({ width: 320, height: 480 });
    await player.goto(sheet.href);
    await playerChecks(player);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
