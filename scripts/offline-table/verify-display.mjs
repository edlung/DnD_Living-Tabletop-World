/* global window, document, innerWidth, innerHeight, getComputedStyle -- local browser checks */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

async function panel(dm) {
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [667, 375],
    [844, 390],
    [768, 1024],
    [1024, 640],
    [1280, 720],
    [1366, 768],
  ]) {
    await dm.setViewportSize({ width, height });
    const hidden = await dm.evaluate(() => {
      const failures = [];
      const find = (s) => document.querySelector(s);
      const area = find('.panel-body');
      const preview = find('#cast-preview').getBoundingClientRect();
      if (
        find('.frame-map') &&
        preview.bottom > find('.cast-actions').getBoundingClientRect().top + 1
      )
        failures.push('map preview clipped');
      const info = find('.encounter-info').getBoundingClientRect();
      if (info.height && info.top < preview.bottom - 1) failures.push('battle overlaps the sheet');
      if (area.scrollWidth > area.clientWidth + 1) failures.push('horizontal overflow');
      for (const node of document.querySelectorAll(
        '.cast-actions button, .cast-status button, [data-now], [data-dismiss], .focus-tools button',
      )) {
        if (!node.offsetWidth) continue;
        const r = node.getBoundingClientRect();
        const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (
          !node.contains(target) ||
          r.left < -1 ||
          r.right > innerWidth + 1 ||
          r.top < -1 ||
          r.bottom > innerHeight + 1
        )
          failures.push(node.innerText || node.className);
      }
      return failures;
    });
    assert.deepEqual(hidden, [], 'Display controls at ' + width + ' × ' + height);
  }
}
async function checkCards(dm, tv) {
  const cards = await dm.evaluate(() =>
    Object.values(window.Lighthouse.handouts).map(({ title, text }) => ({
      kind: 'event',
      art: 'harbor',
      title,
      text,
    })),
  );
  assert.equal(cards.length, 17);
  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1720, 720],
    [3840, 2160],
  ]) {
    await tv.setViewportSize({ width, height });
    await expect(dm.locator('[data-display-size]')).toContainText(width + ' × ' + height);
    const failures = await tv.evaluate(async (cards) => {
      const host = document.querySelector('#frame');
      const errors = [];
      await document.fonts.ready;
      for (const card of cards) {
        host.innerHTML = window.PublicFrames.markup(card);
        window.dispatchEvent(new Event('resize'));
        const box = host.querySelector('.frame-caption');
        const title = box.querySelector('h1').getBoundingClientRect();
        const p = box.querySelector('p');
        const text = p.getBoundingClientRect();
        if (
          box.scrollHeight > box.clientHeight + 1 ||
          box.scrollWidth > box.clientWidth + 1 ||
          title.top < innerHeight * 0.035 ||
          text.bottom > innerHeight * 0.965 ||
          text.right > innerWidth * 0.965 ||
          parseFloat(getComputedStyle(p).fontSize) < innerHeight * 0.037 ||
          p.innerText !== card.text
        )
          errors.push(card.title);
      }
      return errors;
    }, cards);
    assert.deepEqual(failures, [], 'Entire handout visible at ' + width);
  }
}
async function checkMap(dm, tv) {
  const b = (s) => dm.locator(s).click();
  await b('[data-kind=map]');
  await expect(tv.locator('.frame-event')).toBeVisible();
  await b('[data-project]');
  const preview = dm.locator('#cast-preview .frame-map');
  await expect(preview).toHaveAttribute('role', 'button');
  await expect(tv.locator('.frame-map')).toHaveAttribute('data-zoom', '1');
  await panel(dm);
  await b('[data-in]');
  for (let i = 0; i < 13; i++) await preview.press('ArrowUp');
  await expect
    .poll(() =>
      tv.locator('.map-spot').evaluate((pin) => {
        const r = pin.getBoundingClientRect();
        const img = pin.parentElement.querySelector('img').getBoundingClientRect();
        const h = Math.min(img.height, (img.width * 3) / 4);
        return (
          r.top > innerHeight * 0.035 &&
          Math.abs(r.y + r.height / 2 - (img.top + (img.height - h) / 2)) < 2
        );
      }),
    )
    .toBe(true);
  await b('[data-kind=portrait]');
  await b('[data-live-map]');
  await expect(tv.locator('.frame-map')).toHaveAttribute('data-zoom', '2');
  await tv.reload();
  await expect(tv.locator('.frame-map')).toHaveAttribute('data-zoom', '2');
  await expect(tv.locator('.map-spot')).toBeVisible();
  await b('[data-unpin]');
  await expect(tv.locator('.map-spot')).toBeHidden();
}
async function checkBoard(dm, tv) {
  const b = (s) => dm.locator(s).click();
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await b('[data-turn]');
  await expect(tv.locator('.frame-map')).toBeVisible();
  await b('[data-project]');
  await expect(tv.locator('.battle-view')).toBeVisible();
  await panel(dm);
  for (const [width, height] of [
    [1280, 720],
    [1024, 768],
    [1920, 1080],
    [390, 844],
  ]) {
    await tv.setViewportSize({ width, height });
    const visible = await tv.evaluate(() => {
      const find = (s) => document.querySelector(s);
      const caption = find('.battle-caption');
      const key = find('.battle-key');
      const field = find('.battle-field').getBoundingClientRect();
      const active = key.querySelector('[aria-current]');
      const pieces = [...document.querySelectorAll('.battle-token')];
      const safe = (node) => {
        const r = node.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.left >= innerWidth * 0.035 - 1 &&
          r.top >= innerHeight * 0.035 - 1 &&
          r.right <= innerWidth * 0.965 + 1 &&
          r.bottom <= innerHeight * 0.965 + 1
        );
      };
      return (
        [
          ...caption.children,
          ...key.children,
          ...document.querySelectorAll('.battle-axis span'),
        ].every(safe) &&
        field.bottom <= find('#fullscreen').getBoundingClientRect().top + 1 &&
        (field.right <= key.getBoundingClientRect().left + 1 ||
          field.bottom <= key.getBoundingClientRect().top + 1) &&
        active.querySelector('b').innerText === find('.battle-token.active b').innerText &&
        active.innerText.includes('Тэс') &&
        active.innerText.includes('Б4') &&
        pieces.length === key.children.length &&
        pieces.every(
          (token, i) =>
            token.querySelector('b').innerText === String(i + 1) &&
            key.children[i].querySelector('span').innerText === token.title,
        ) &&
        !/Защита|Здоровье|Состояния|Только мастер/.test(document.body.innerText)
      );
    });
    assert.ok(visible, 'Readable public board at ' + width);
  }
  await b('[data-turn]');
  await expect(tv.locator('.battle-key [aria-current]')).toContainText('Ася');
  await b('[data-kind=event]');
  await expect(dm.locator('[data-now]')).toContainText('Ася');
  await expect(tv.locator('.battle-view')).toBeVisible();
}
async function checkRemote(dm, tv) {
  const send = (n) =>
    dm.evaluate((n) => {
      const roll = window.TableRolls.create('dm', 20, 1, 2, 'perception');
      roll.faces = [n];
      return window.TableProjector.publish(window.RollLink.packet(roll, 15000));
    }, n);
  await tv.setViewportSize({ width: 1280, height: 720 });
  const remote = dm.locator('[data-advance-tv]');
  const result = tv.locator('[data-roll-result]');
  await send(12);
  await expect(result).toHaveAttribute('data-total', '14');
  await expect(dm.locator('[data-now]')).toContainText('Итог броска');
  await send(7);
  await expect(remote).toContainText('Следующий бросок · 1');
  const id = await remote.getAttribute('data-throw-id');
  await remote.click();
  await expect(result).toHaveAttribute('data-total', '9');
  await expect(remote).toHaveText('Убрать итог');
  assert.notEqual(await remote.getAttribute('data-throw-id'), id);
  await remote.click();
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(tv.locator('.battle-key [aria-current]')).toContainText('Ася');
  await send(13);
  await expect(remote).toBeVisible();
  await dm.keyboard.press('Shift+h');
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await expect(remote).toBeHidden();
}
export async function checkDisplay(browser, entry) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 720 },
  });
  ctx.setDefaultTimeout(6500);
  const problems = [];
  ctx.on('page', (p) => {
    p.on('pageerror', (e) => problems.push(e.message));
    p.on('websocket', (s) => problems.push(s.url()));
  });
  ctx.on('request', (r) => {
    if (/^https?:/.test(r.url())) problems.push(r.url());
  });
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    await dm.locator('[data-action=cast]').waitFor();
    await dm.keyboard.press('t');
    await dm.locator('[data-kind=event]').click();
    await dm.locator('#cast-select select').selectOption({ index: 1 });
    const title = await dm.locator('#cast-preview h1').innerText();
    assert.equal(ctx.pages().length, 1);
    const popup = dm.waitForEvent('popup');
    await dm.locator('[data-tv-window]').click();
    const tv = await popup;
    await expect(tv.locator('.frame-idle')).toContainText('Подключено');
    await expect(dm.locator('[data-now]')).toContainText('Ожидание');
    await expect(tv.locator('#frame')).not.toContainText(title);
    await dm.locator('[data-project]').click();
    await expect(tv.locator('.frame-event h1')).toHaveText(title);
    await expect(dm.locator('[data-now]')).toContainText('На ТВ сейчас');
    assert.ok(
      await tv.evaluate(() => !window.Lighthouse && !window.DMBook && !window.TableSceneChecks),
    );
    await panel(dm);
    await checkCards(dm, tv);
    await tv.setViewportSize({ width: 1280, height: 720 });
    await checkMap(dm, tv);
    await checkBoard(dm, tv);
    await checkRemote(dm, tv);
    await tv.close();
    await expect(dm.locator('[data-now]')).toHaveText('ТВ закрыт');
    await expect(dm.locator('[data-idle]')).toBeDisabled();
    assert.deepEqual(problems, []);
  } finally {
    await ctx.close();
  }
}
