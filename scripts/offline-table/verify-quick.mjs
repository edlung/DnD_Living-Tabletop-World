/* global document -- The layout pass runs inside the offline book. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

// One isolated table. Looking something up must never move the party or publish a frame.
export async function checkQuick(browser, entry) {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 768 },
  });
  const errors = [];
  context.on('page', (p) => p.on('pageerror', (error) => errors.push(error.message)));
  context.on('request', (r) => {
    if (/^(https?|wss?):/.test(r.url())) errors.push(r.url());
  });
  const dm = await context.newPage();
  dm.setDefaultTimeout(6000);
  const item = (s) => dm.locator(s);
  const tap = (s) => item(s).click();
  const tab = (key) => tap('[data-tab=' + key + ']');
  const esc = () => dm.keyboard.press('Escape');
  const title = item('#panel-title');
  const body = item('#page-body');
  const top = () => body.evaluate((e) => e.scrollTop);
  const search = async (query) => {
    await tap('[data-reader-search]');
    await item('[data-query]').fill(query);
    await tap('[data-found="0"]');
    await expect(item('[data-match-preview]')).toBeVisible();
  };
  try {
    await dm.goto(entry.href);
    await layouts(dm);
    await dm.setViewportSize({ width: 1366, height: 768 });
    await tap('[data-action=story]');
    await dm.keyboard.press('PageDown');
    await expect.poll(top).toBeGreaterThan(0);
    const reading = await top();
    await esc();
    await tap('[data-action=story]');
    await expect.poll(top).toBeCloseTo(reading, 0);
    // Close and reopen before either the scroll or the close event is delivered.
    const quickReturn = await dm.evaluate(() => {
      const area = document.querySelector('#page-body');
      area.scrollTop = Math.round(area.scrollTop / 2);
      const position = area.scrollTop;
      document.querySelector('[data-dismiss]').click();
      document.querySelector('[data-action=story]').click();
      return position;
    });
    assert.ok(quickReturn > 0 && quickReturn < reading);
    await expect.poll(top).toBeCloseTo(quickReturn, 0);
    await tap('[data-flip="1"]');
    await tab('guide');
    await tap('[data-note]');
    const note = 'Корабль с синим парусом <b>Тэс</b>';
    await item('[name=decision]').fill(note);
    await tap('[data-decision] [type=submit]');
    await expect(item('.save-status')).toHaveText('Запись сохранена');
    await tab('materials');
    await tap('details.person:first-of-type summary');
    await body.evaluate((e) => (e.scrollTop = 245));
    const initial = await top();
    assert.ok(initial > 0);
    await search('Шпуль');
    const preview = item('[data-match-preview]');
    await expect(preview).toContainText('латунный');
    await expect(preview).not.toContainText('spool');
    await expect(item('h1')).toHaveText('Три одинаковых звона');
    await tap('[data-results]');
    await expect(item('[data-query]')).toHaveValue('Шпуль');
    await expect(item('[data-found="0"]')).not.toContainText('spool');
    await esc();
    await expect(item('[data-reader-search]')).toBeFocused();
    await expect(item('details.person').first()).toHaveJSProperty('open', true);
    await expect.poll(top).toBeCloseTo(initial, 0);
    await search('веселую песенку');
    await expect(preview.locator('mark').first()).toContainText('весёлую');
    await esc();
    await search('синим парусом');
    await expect(preview).toContainText(note);
    await expect(preview.locator('b')).toHaveCount(0);
    await esc();
    await expect.poll(top).toBeCloseTo(initial, 0);
    await esc();
    await dm.reload();
    await expect(item('h1')).toHaveText('Три одинаковых звона');
    await tap('[data-action=desk]');
    await tap('[data-mode=find]');
    await item('[data-query]').fill('весёлую песенку');
    await tap('[data-found="0"]');
    await expect(item('h1')).toHaveText('Три одинаковых звона');
    await tap('[data-visit-match]');
    await expect(item('.read-aloud')).toContainText('весёлую песенку');

    await tab('materials');
    const card = item('details').filter({ hasText: 'Приглашение на Первую Звезду' }).first();
    await card.locator('summary').click();
    await expect(card.locator('[data-cast=event]')).toBeInViewport();
    await tap('[data-screen]');
    await expect(item('[data-next-frame]')).toContainText('Приглашение на Первую Звезду');
    assert.equal(context.pages().length, 1);
    await esc();
    await card.locator('[data-cast=event]').click();
    const opened = dm.waitForEvent('popup');
    await tap('[data-project]');
    const tv = await opened;
    const frame = tv.locator('#frame');
    await expect(frame).toContainText('Приглашение на Первую Звезду');
    const shown = await frame.innerText();
    await esc();
    await tab('quick');
    await tap('[data-flip="1"]');
    await expect(item('[data-tab=quick]')).toHaveAttribute('aria-pressed', 'true');
    await expect(item('[data-quick-choices]')).toContainText('Проследить за фонарём');
    await expect(item('[data-quick-check]')).toContainText('Сл 10');
    await expect(item('[data-quick-help]')).toContainText('Дворник');
    await tap('.guide-tools [data-dice]');
    await item('[name=reported]').check();
    await item('[name=total]').fill('7');
    await tap('#roll-form [type=submit]');
    await expect(item('[data-recent-check]')).toContainText('Неудача');
    await tap('[data-add-result]');
    await expect(item('[name=decision]')).toHaveValue(/Сл 10/);
    await tab('guide');
    await expect(item('[name=decision]')).toHaveValue(/Корабль.*\n.*Сл 10/);
    await tab('quick');
    await tap('[data-contents]');
    await tap('[data-scene-link="5"]');
    await tap('[data-show-routes]');
    await tap('[data-island="15"]');
    await expect(title).toHaveText('Что именно сломалось');
    await tap('[data-route-back]');
    await expect(title).toHaveText('Письмо без адреса');
    await expect(item('[data-island="15"]')).toBeInViewport();
    await tap('[data-island="24"]');
    await tap('[data-reader-council]');
    await expect(item('[data-council]')).toBeVisible();
    await tap('[data-offer-tv=plans]');
    await expect(item('#cast-preview')).toBeVisible();
    await esc();
    await expect(item('[data-council]')).toBeVisible();
    await esc();
    await expect(item('[data-tab=quick]')).toHaveAttribute('aria-pressed', 'true');
    await tab('guide');
    await tap('[data-plan-link]');
    await esc();
    await expect(item('[data-reader-council]')).toBeFocused();
    await dm.keyboard.press('ArrowLeft');
    await expect(title).toHaveText('Письмо без адреса');
    await expect(frame).toHaveText(shown, { useInnerText: true });
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

// Recheck the original five sizes on both engines. Measure the whole printed
// block against the reading pane, not just the existence of an off-screen node.
async function layouts(dm) {
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [1024, 768],
    [390, 844],
    [844, 390],
  ]) {
    await dm.setViewportSize({ width, height });
    // The scene controls appear after the book has loaded its images and fonts.
    // A key sent at document load can precede the first interactive frame.
    await expect(dm.locator('[data-action=story]')).toBeVisible();
    await dm.keyboard.press('q');
    await expect(dm.locator('[data-tab=quick]')).toHaveAttribute('aria-pressed', 'true');
    const problems = await dm.evaluate(async () => {
      await document.fonts.ready;
      const results = [];
      const find = (s) => document.querySelector(s);
      for (let i = 0; i < 36; i++) {
        const area = find('#page-body');
        const stop = area.getBoundingClientRect().bottom;
        const start = find('.guide-tools').getBoundingClientRect().bottom;
        const issue = (s) => results.push([i + 1, s]);
        for (const selector of [
          '[data-quick-choices]',
          '[data-quick-check]',
          '[data-quick-help]',
          '.quick-prompt',
        ]) {
          const box = find(selector).getBoundingClientRect();
          if (box.top < start - 1 || box.bottom > stop + 1 || !box.height) issue(selector);
        }
        for (const selector of [
          '#panel',
          '.leaf',
          '.page-body',
          '.leaf-footer',
          '.guide-tools',
          '.paper-tabs',
        ]) {
          const block = find(selector);
          if (block.scrollWidth > block.clientWidth + 1) issue(selector);
        }
        if (i < 35) find('[data-flip="1"]').click();
      }
      return results;
    });
    assert.deepEqual(
      problems,
      [],
      'Reading area ' + width + ' × ' + height + ' · ' + JSON.stringify(problems),
    );
    await dm.keyboard.press('Escape');
    await dm.getByRole('button', { name: 'Главы', exact: true }).click();
    await dm.getByRole('button', { name: 'Оглавление', exact: true }).click();
    await dm.locator('[data-scene-link="0"]').click();
  }
}
