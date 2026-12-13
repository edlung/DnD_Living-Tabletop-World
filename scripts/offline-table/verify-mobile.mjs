/* global document, innerWidth, innerHeight, MutationObserver -- Browser callbacks for the touch layout. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

async function fits(view, selector) {
  const items = view.locator(selector).filter({ visible: true });
  await expect(items.first()).toBeVisible();
  await expect
    .poll(() =>
      items.evaluateAll((nodes) => {
        const outside = [];
        for (const node of nodes) {
          const { left, top, right, bottom, width } = node.getBoundingClientRect();
          if (
            width &&
            (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1)
          )
            outside.push(node.getAttribute('aria-label') || node.id || node.className);
        }
        return outside;
      }),
    )
    .toEqual([]);
}

export async function checkMobile(browser, entry, playerEntry) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 375, height: 667 },
  });
  const problems = [];
  context.on('page', (p) => {
    p.on('pageerror', (e) => problems.push(e.message));
    p.on('websocket', (socket) => problems.push(socket.url()));
  });
  context.on('request', (r) => {
    if (/^(https?|wss?):/.test(r.url())) problems.push(r.url());
  });
  const dm = await context.newPage();
  await dm.goto(entry.href);
  await expect(dm.locator('h1')).toHaveText('Ваш стол на празднике');
  const tap = (id) => dm.locator('[data-action="' + id + '"]').tap();
  for (const [width, height] of [
    [375, 667],
    [667, 375],
    [844, 390],
    [568, 320],
    [320, 568],
  ]) {
    await dm.setViewportSize({ width, height });
    await fits(dm, '#stage, #controls button');
    await tap('chapters');
    await expect(dm.locator('[data-action^="chapter-"]:visible')).toHaveCount(12);
    await fits(dm, '#controls button');
    await tap('chapter-0');
    await tap('atlas');
    await fits(dm, '#controls button');
    await tap('place-orchard');
    await tap('chapter-2');
    await expect(dm.locator('h1')).toHaveText('Пикник среди недозрелых яблок');
    await tap('guide');
    await expect(dm.locator('#page-body')).toContainText('Как вести сцену');
    await expect(dm.locator('[data-screen]')).toBeInViewport();
    await expect(dm.locator('[data-reader-mark]')).toBeInViewport();
    await fits(dm, '.leaf-footer button');
    const size = await dm.locator('#page-body').boundingBox();
    assert.ok(size.height >= height * 0.5, 'At least half the viewport for reading');
    await dm.locator('[data-dismiss]').tap();
  }
  await tap('next');
  await tap('journal');
  const draft = 'Сохранить при повороте экрана';
  await dm.locator('#note').fill(draft);
  await dm.setViewportSize({ width: 667, height: 375 });
  await expect(dm.locator('#note')).toHaveValue(draft);
  await dm.locator('[data-dismiss]').tap();
  await tap('guide');
  await expect(dm.locator('textarea')).toHaveValue(draft);
  await dm.locator('[data-contents]').tap();
  await dm.locator('[data-dismiss]').tap();
  await expect(dm.locator('textarea')).toHaveValue(draft);
  await dm.locator('[data-screen]').tap();
  await expect(dm.locator('[data-project]')).toBeVisible();
  assert.equal(context.pages().length, 1, 'Preview alone must not open the display');
  await dm.locator('[data-dismiss]').tap();
  await expect(dm.locator('textarea')).toHaveValue(draft);
  await dm.locator('[data-dismiss]').tap();
  await tap('cast');
  await dm.locator('[data-kind="place"]').tap();
  const opened = dm.waitForEvent('popup');
  await dm.locator('[data-project]').tap();
  const tv = await opened;
  await tv.setViewportSize({ width: 844, height: 390 });
  await expect(tv.locator('.frame-place')).toBeVisible();
  await expect(tv.locator('body')).not.toContainText(draft);
  await dm.locator('[data-dismiss]').tap();
  await tap('guide');
  await dm.locator('[data-note]').tap();
  await expect(dm.locator('.save-status')).toBeInViewport();
  await dm.locator('[data-screen]').tap();
  await dm.locator('[data-kind="map"]').tap();
  await expect(dm.locator('#cast-preview .frame-map')).toBeVisible();
  await expect(tv.locator('.frame-place')).toBeVisible();
  await dm.locator('[data-dismiss]').tap();
  await expect(dm.locator('textarea')).toHaveValue(draft);
  await expect(dm.locator('textarea')).toBeInViewport();
  await expect(tv.locator('body')).not.toContainText(draft);
  await dm.locator('[data-dismiss]').tap();
  await tap('dice');
  await fits(dm, '#roll-form, #roll-form button');
  await dm.getByLabel('2d6', { exact: true }).check();
  await dm.getByRole('button', { name: 'Бросить', exact: true }).tap();
  await expect(dm.locator('[data-roll-result]')).toHaveAttribute('data-total', /\d+/);
  await fits(dm, '.throw-caption, .throw-receipt, .end-throw');
  const field = await dm.locator('.throw-field').boundingBox();
  const receipt = await dm.locator('.throw-receipt').boundingBox();
  assert.ok(field.x + field.width <= receipt.x || field.y + field.height <= receipt.y);
  await expect(tv.locator('#throw')).toBeHidden();
  await dm.locator('.end-throw').tap();
  await tap('dice');
  await dm.getByLabel('2d6', { exact: true }).check();
  await dm.getByLabel('Всем на ТВ').check();
  // The TV clears automatically after 3.1 seconds. Capture the actual rendered
  // total and layout when they appear, even if the book is still painting.
  await tv.locator('#throw').evaluate((host) => {
    const observer = new MutationObserver(() => {
      const result = host.querySelector('[data-roll-result]');
      if (!result?.dataset.total || host.hidden) return;
      const boxes = [...host.querySelectorAll('.throw-caption, .throw-field, .throw-receipt')].map(
        (node) => node.getBoundingClientRect(),
      );
      host.dataset.fits = String(
        boxes.length === 3 &&
          boxes.every(
            (r) =>
              r.width > 0 &&
              r.height > 0 &&
              r.left >= -1 &&
              r.top >= -1 &&
              r.right <= innerWidth + 1 &&
              r.bottom <= innerHeight + 1,
          ),
      );
      host.dataset.shown = result.dataset.total;
      observer.disconnect();
    });
    observer.observe(host, { attributes: true, subtree: true, attributeFilter: ['data-total'] });
  });
  await dm.getByRole('button', { name: 'Бросить', exact: true }).tap();
  const result = dm.locator('[data-roll-result]');
  await expect(result).toHaveAttribute('data-total', /\d+/, { timeout: 12000 });
  await expect(tv.locator('#throw')).toHaveAttribute(
    'data-shown',
    await result.getAttribute('data-total'),
    { timeout: 12000 },
  );
  await expect(tv.locator('#throw')).toHaveAttribute('data-fits', 'true');
  await dm.locator('.end-throw').tap();
  await tap('cast');
  await dm.getByRole('button', { name: 'Скрыть показ' }).tap();
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await expect(tv.locator('#throw')).toBeHidden();

  const player = await context.newPage();
  await player.setViewportSize({ width: 568, height: 320 });
  await player.goto(playerEntry.href);
  await expect(player.locator('#hero-hp')).toHaveText('24 / 24');
  await fits(player, '.mast nav, .vitals, #hero-hp');
  await player.locator('[data-hp="-1"]').tap();
  await player.setViewportSize({ width: 320, height: 568 });
  await expect(player.locator('#hero-hp')).toHaveText('23 / 24');
  assert.ok(await player.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await player.setViewportSize({ width: 320, height: 480 });
  await fits(player, '.vitals, #hero-hp, .mast nav');
  await dm.setViewportSize({ width: 320, height: 480 });
  await dm.locator('[data-kind="place"]').tap();
  await fits(dm, '[data-project], #cast-preview, [data-dismiss]');
  const preview = await dm.locator('#cast-preview').boundingBox();
  const submit = await dm.locator('[data-project]').boundingBox();
  assert.ok(preview.y + preview.height <= submit.y + 1);
  await context.close();
  assert.deepEqual(problems, []);
}
