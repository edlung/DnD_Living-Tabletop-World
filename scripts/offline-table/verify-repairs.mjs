/* global window, document -- evaluated in disposable browser contexts. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { openTV, contents } from './verify-stage.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const escape = (page) => page.keyboard.press('Escape');
const key = 'ltw:offline:lighthouse:1:';
const action = (dm, id) => dm.locator('[data-action="' + id + '"]').click();
async function pageAt(context, url) {
  const page = await context.newPage();
  await page.goto(url.href);
  return page;
}
async function health(context, entry, sheet) {
  const a = await pageAt(context, sheet);
  await a.evaluate((k) => localStorage.setItem(k, '1'), key + 'hp-asya');
  await a.reload();
  const b = await pageAt(context, sheet);
  for (const p of [a, b]) {
    await p.evaluate(() => {
      window.interrupted = false;
      window.addEventListener('life-change', () => {
        if (document.querySelector('#hero-hp').textContent.includes('—')) window.interrupted = true;
      });
    });
  }
  const hp = (p) => p.locator('#hero-hp');
  const change = (p, delta) => p.locator('[data-hp="' + delta + '"]').click();
  await change(a, 1);
  await change(a, 1);
  await change(b, -1);
  for (const p of [a, b]) await expect(hp(p)).toHaveText('2 / 24');
  await Promise.all([change(a, 1), change(b, 1)]);
  await expect(hp(a)).toHaveText('4 / 24');
  // The second write may take the Web Lock before the tab observes the
  // first tab's storage event. Repeat both orders without waiting for a paint.
  for (let i = 0; i < 12; i++) {
    const delta = i % 2 === 0 ? 1 : -1;
    await Promise.all(
      [a, b].map((p) =>
        p.evaluate((value) => {
          document.querySelector('[data-hp="' + value + '"]').click();
        }, delta),
      ),
    );
    const expected = String(delta === 1 ? 6 : 4);
    await expect
      .poll(
        () =>
          Promise.all(
            [a, b].map((p) => p.evaluate((k) => localStorage.getItem(k), key + 'hp-asya')),
          ),
        { intervals: [10, 20, 50] },
      )
      .toEqual([expected, expected]);
    const d = await a.evaluate((k) => JSON.parse(localStorage.getItem(k)).asya, key + 'sheetLife');
    assert.equal(d.hp, Number(expected));
    assert.equal(d.version, 7 + i * 2);
    assert.equal(d.log[0].to, d.hp);
  }
  // A second tap in the same turn also queues a relative change.
  await a.evaluate(() => {
    const plus = document.querySelector('[data-hp="1"]');
    plus.click();
    plus.click();
  });
  for (const p of [a, b]) await expect(hp(p)).toHaveText('6 / 24');
  for (const p of [a, b]) assert.equal(await p.evaluate(() => window.interrupted), false);
  await b.close();
  const choose = async (id) => {
    await a.locator('#choose-hero').click();
    await a.locator('[data-hero="' + id + '"]').click();
  };
  for (const n of [22, 0]) {
    // Simulate an old sheet with only its scalar HP key, before the first v9 write.
    await a.evaluate(
      ({ key, v }) => {
        localStorage.removeItem(key + 'sheetLife');
        localStorage.setItem(key + 'hp-asya', String(v));
      },
      { key, v: n + 1 },
    );
    await a.reload();
    await a.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.endsWith('hp-asya') && !window.acceptWrites) throw new Error('quota');
        return set.call(this, k, v);
      };
    });
    await change(a, -1);
    await expect(a.locator('[data-retry]')).toBeVisible();
    await choose('finn');
    await a.getByRole('button', { name: 'Открыть Асю' }).click();
    await expect(hp(a)).toHaveText(n + ' / 24');
    await a.evaluate(() => {
      window.acceptWrites = true;
    });
    await a.locator('[data-retry]').click();
    await expect(a.locator('[data-retry]')).toBeHidden();
    await a.reload();
    await expect(hp(a)).toHaveText(n + ' / 24');
  }
  await expect(a.locator('[data-zero]')).toContainText('мастер');
  await a.locator('#dice-open').click();
  await expect(a.locator('.form-note')).toContainText('этом устройстве');
  await button(a, 'Бросить').click();
  await expect(a.locator('[data-roll-result]')).toBeVisible();
  await escape(a);
  await change(a, 1);
  await expect(a.locator('[data-zero]')).toBeHidden();
}
async function journal(context, entry) {
  const a = await pageAt(context, entry),
    b = await pageAt(context, entry);
  for (const p of [a, b]) {
    await action(p, 'journal');
    await p.locator('#note').fill(p === a ? 'Один' : 'Два <img>');
  }
  // A peer can commit between Playwright's actionability check and click.
  // Race both native clicks, including the case where the second is disabled.
  const save = (p) => button(p, 'Сохранить запись').evaluate((b) => b.click());
  await Promise.all([save(a), save(b)]);
  const conflict = (p) => p.locator('[data-conflict]');
  await expect
    .poll(async () => Number(await conflict(a).isVisible()) + Number(await conflict(b).isVisible()))
    .toBe(1);
  const loser = (await conflict(a).isVisible()) ? a : b,
    winner = loser === a ? b : a;
  await expect(button(loser, 'Сохранить запись')).toBeDisabled();
  await expect(button(winner, 'Сохранить запись')).toBeEnabled();
  const mine = await loser.locator('#note').inputValue();
  await expect(conflict(loser)).toContainText(await winner.locator('#note').inputValue());
  await expect(conflict(loser).locator('img')).toHaveCount(0);
  await escape(loser);
  await action(loser, 'guide');
  await expect(loser.locator('textarea')).toHaveValue(mine);
  await loser.locator('[data-use-mine]').click();
  await expect(winner.locator('#note')).toHaveValue(mine);
  await winner.reload();
  await action(winner, 'journal');
  await expect(winner.locator('#note')).toHaveValue(mine);
}
async function display(context, entry) {
  const dm = await pageAt(context, entry);
  const playerReady = dm.waitForEvent('popup');
  await action(dm, 'player-open');
  const player = await playerReady;
  await player.locator('#dice-open').click();
  const audience = player.getByLabel('Всем на ТВ');
  await expect(audience).toBeDisabled();
  const opened = dm.waitForEvent('popup');
  await openTV(dm);
  await dm.locator('[data-kind="map"]').click();
  await dm.locator('[data-project]').click();
  const tv = await opened;
  await expect(tv.locator('#frame')).toContainText('Архипелаг');
  await expect(audience).toBeEnabled();
  await expect(player.locator('.form-note')).toContainText('ТВ мастера');
  await audience.check();
  await dm.reload();
  await expect(dm.locator('#tv-status')).toContainText('Архипелаг');
  await tv.close();
  await expect(dm.locator('#tv-status')).toHaveText('ТВ закрыт');
  await expect(audience).toBeDisabled();
  await expect(player.getByLabel('Только я')).toBeChecked();
  const roll = async () => {
    await action(dm, 'dice');
    await dm.getByLabel('Всем на ТВ').check();
    await button(dm, 'Бросить').click();
    await button(dm, 'Закрыть результат').click();
  };
  const next = dm.waitForEvent('popup');
  await roll();
  const screen = await next;
  await expect(screen.locator('#throw')).toBeVisible();
  await expect(screen.locator('.frame-idle')).toBeAttached();
  await roll();
  await openTV(dm);
  await dm.locator('[data-idle]').click();
  await expect(screen.locator('#throw')).toBeHidden();
  await screen.reload();
  await expect(screen.locator('.frame-idle')).toBeVisible();
  await expect.poll(() => dm.locator('#tv-status').textContent()).toContain('Ожидание');
  await expect(screen.locator('#throw')).toBeHidden();
  await dm.locator('[data-kind="battle"]').click();
  await dm.locator('[data-project]').click();
  await expect(screen.locator('.battle-caption')).toBeVisible();
  await dm.locator('[data-turn]').click();
  await expect(dm.locator('[data-restart]')).toBeVisible();
  await screen.close();
  await expect(dm.locator('[data-turn]')).toBeHidden();
  await expect(dm.locator('[data-restart]')).toBeHidden();
  await expect(dm.locator('[data-idle]')).toBeDisabled();
}
async function route(context, entry) {
  const dm = await pageAt(context, entry);
  for (const start of [12, 6, 9]) {
    await contents(dm);
    await expect(dm.locator('.route-help')).toContainText('3–8');
    await expect(dm.locator('.toc')).toContainText('минут');
    await dm.locator('[data-scene-link="' + start + '"]').click();
  }
  const title = await dm.locator('h1').textContent();
  await action(dm, 'mark');
  await dm.reload();
  await expect(dm.locator('h1')).toHaveText(title);
  await contents(dm);
  await dm.locator('[data-scene-link="27"]').click();
  await action(dm, 'story');
  await dm.locator('[data-tab="materials"]').click();
  await expect(dm.locator('#page-body')).toContainText('Копия капитанского письма');
  await expect(
    dm.locator('.paper-fold summary').filter({ hasText: 'Копия капитанского письма' }),
  ).toHaveCount(1);
}
// Compare every printed or manual option, for each supported hero, to
// the sheet. This is a read-only form check. Nothing reaches the display.
function checkForms() {
  let count = 0;
  const errors = [];
  for (const { page } of window.Lantern.pages) {
    if (!page.check.options.length && !page.manualDcs.length) continue;
    window.TableSceneChecks.open(page, () => false);
    const form = document.querySelector('#roll-form'),
      dialog = document.querySelector('dialog');
    dialog.scrollTop = 0;
    const box = form.querySelector('button').getBoundingClientRect();
    if (
      box.top < 0 ||
      box.bottom > window.innerHeight + 1 ||
      form.scrollWidth > form.clientWidth + 1
    )
      errors.push(page.key + ' layout');
    for (const [id, hero] of Object.entries(window.LighthouseHeroes)) {
      form.elements.actor.value = id;
      for (const option of form.elements.check.options) {
        if (!option.value) continue;
        const printed = page.check.options[Number(option.value)];
        for (const dc of printed ? [printed.dc] : page.manualDcs) {
          const name = printed ? (printed.check.skill ?? printed.check.ability) : option.value;
          form.elements.check.value = option.value;
          if (!printed) form.elements.dc.value = String(dc);
          form.dispatchEvent(new window.Event('change'));
          const mod = hero.skills[name] ?? hero.abilities.find((a) => a.key === name).modifier;
          const expected = hero.name + ' · d20 ' + window.AtTable.signed(mod) + ' · Сл ' + dc;
          count++;
          if (
            form.elements.audience.value !== 'self' ||
            form.querySelector('output').textContent !== expected ||
            form.querySelector('button').disabled
          )
            errors.push([page.key, id, name, dc]);
        }
      }
    }
    dialog.close();
  }
  return { count, errors };
}
async function compact(context, entry) {
  const dm = await pageAt(context, entry);
  const visible = async (selector) => {
    const box = await dm.locator(selector).boundingBox();
    assert.ok(
      box && box.y >= -1 && box.y + box.height <= dm.viewportSize().height + 1,
      selector + ' ' + JSON.stringify(box),
    );
  };
  await dm.setViewportSize({ width: 320, height: 480 });
  await visible('[data-action="journal"]');
  await action(dm, 'next');
  assert.deepEqual(await dm.evaluate(checkForms), { count: 210, errors: [] });
  for (const [width, height] of [
    [568, 320],
    [844, 390],
  ]) {
    await dm.setViewportSize({ width, height });
    assert.deepEqual(await dm.evaluate(checkForms), { count: 210, errors: [] });
    await openTV(dm);
    await visible('[data-project]');
    await visible('[data-dismiss]');
    await escape(dm);
    await action(dm, 'journal');
    await visible('.journal [type="submit"]');
    await escape(dm);
    await action(dm, 'guide');
    await dm.locator('[data-dice]').first().click();
    await visible('#roll-form [type="submit"]');
    await escape(dm);
    await expect(dm.locator('#page-body')).toBeVisible();
    await escape(dm);
    await expect(dm.locator('#panel')).toBeHidden();
  }
  if (context.browser().browserType().name() === 'chromium') {
    await dm.emulateMedia({ forcedColors: 'active' });
    for (const [width, height] of [
      [390, 844],
      [568, 320],
      [1366, 768],
    ]) {
      await dm.setViewportSize({ width, height });
      await expect
        .poll(() =>
          dm
            .locator('#controls button:visible')
            .evaluateAll((buttons) =>
              buttons
                .filter(
                  (b) =>
                    b.scrollWidth > b.clientWidth + 1 ||
                    b.scrollHeight > b.clientHeight + 1 ||
                    !b.getAttribute('aria-label'),
                )
                .map((b) => b.dataset.action),
            ),
        )
        .toEqual([]);
    }
    await dm.locator('[data-action="next"]').focus();
    await dm.keyboard.press('Enter');
    await expect(dm.locator('[data-action="next"]')).toBeFocused();
  }
}
async function preferences(context, entry, sheet) {
  // Count actual requests to play a sample independent of the OS mixer.
  await context.addInitScript(() => {
    window.samples = [];
    window.Audio = class {
      constructor(url) {
        this.url = url;
      }
      async play() {
        window.samples.push(this.url);
      }
    };
  });
  const player = await pageAt(context, sheet);
  const samples = () => player.evaluate(() => window.samples.length);
  for (const [motion, sound] of [
    [false, false],
    [false, true],
    [true, true],
    [true, false],
  ]) {
    await player.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
    if ((await player.evaluate(() => window.Lantern.sound())) !== sound)
      await button(player, sound ? 'Включить звук' : 'Выключить звук').click();
    const before = await samples();
    await player.locator('[data-ability="wis"]').click();
    await expect(player.locator('[data-roll-result]')).toHaveAttribute('data-total', /-?\d+/, {
      timeout: 12000,
    });
    assert.equal(await samples(), before + Number(sound));
    await player.locator('.end-throw').click();
  }
  await player.reload();
  await expect(button(player, 'Включить звук')).toHaveAttribute('aria-pressed', 'false');
  const dm = await pageAt(context, entry);
  await action(dm, 'audio');
  await dm.evaluate(() => window.TableRolls.play(window.TableRolls.create('dm')));
  assert.equal(await dm.evaluate(() => window.samples.length), 1);
  await dm.locator('.end-throw').click();
  const next = dm.waitForEvent('popup');
  await openTV(dm);
  await dm.locator('[data-project]').click();
  const tv = await next;
  await expect(tv.locator('.frame-place')).toBeVisible();
  await escape(dm);
  await action(dm, 'dice');
  await dm.getByLabel('Всем на ТВ').check();
  await button(dm, 'Бросить').click();
  await expect(tv.locator('#throw')).toBeVisible();
  assert.deepEqual(await tv.evaluate(() => window.samples), []);
  await dm.locator('[data-stop-tv]').click();
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(tv.locator('.frame-idle')).toBeVisible();
  assert.equal(
    await dm.evaluate(() => window.PublicFrames.valid({ kind: 'idle', journal: 'private' })),
    false,
  );
  assert.equal(
    await player.evaluate(() => window.TableData.status({ type: 'display-status', active: 'yes' })),
    false,
  );
}
export async function repairs(browser, entry, sheet, only) {
  for (const run of [health, journal, display, route, compact, preferences]) {
    if (only && !only.includes(run.name)) continue;
    const context = await browser.newContext({ offline: true, reducedMotion: 'reduce' });
    const errors = [];
    context.setDefaultTimeout(6000);
    context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
    try {
      await run(context, entry, sheet);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
}
