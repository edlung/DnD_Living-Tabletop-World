/* global window, document, IDBObjectStore -- isolated offline pages */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';

const latest = '[data-resume="0"]';
const save = '[data-save-here]';
const status = '[data-backup-status]';
const dock = 'dock-keepers';
const click = (page, selector) => page.locator(selector).click();
const dismiss = (page) => click(page, '[data-dismiss]');
const restore = async (page) => {
  await Promise.all([page.waitForEvent('load'), click(page, '[data-restore]')]);
};
async function visit(context, url) {
  const p = await context.newPage();
  await p.goto(url.href);
  await p.evaluate(() => document.fonts.ready);
  return p;
}
async function store(page) {
  await click(page, save);
  await expect(page.locator(status)).toContainText('Сохранено в этом браузере');
  await expect(page.locator(latest)).toBeEnabled();
}
async function layout(page, review = false) {
  const buttons = review ? '[data-restore],[data-cancel]' : '.save-actions > *';
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [480, 320],
    [568, 320],
    [844, 390],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate((selector) => {
          const panel = document.querySelector('#panel');
          panel.scrollTop = 0;
          const head = panel.querySelector('header').getBoundingClientRect();
          const bad = panel.scrollWidth > panel.clientWidth + 1 ? ['overflow'] : [];
          const encounter = panel.querySelector('[data-after] select');
          if (encounter && encounter.offsetHeight < 44) bad.push('encounter');
          for (const node of panel.querySelectorAll(selector)) {
            const r = node.getBoundingClientRect();
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            if (
              !node.contains(hit) ||
              r.height < 44 ||
              r.top < head.bottom - 1 ||
              r.bottom > panel.getBoundingClientRect().bottom + 1
            )
              bad.push(node.textContent.trim());
          }
          return bad;
        }, buttons),
      )
      .toEqual([]);
  }
}
async function slot(page, id) {
  await click(page, '[data-profiles] summary');
  await Promise.all([page.waitForEvent('load'), click(page, '[data-slot="' + id + '"]')]);
  assert.equal(await page.evaluate(() => window.TableSlots.id), id);
}
async function book(context, entry) {
  const dm = await visit(context, entry);
  const b = (s) => click(dm, s);
  await b('[data-action=mark]');
  await b('[data-action=next]');
  await dm.keyboard.press('Control+s');
  await expect(dm.locator('[data-position]')).toContainText('Три одинаковых звона');
  await layout(dm);
  await dismiss(dm);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  await b('[data-move]');
  await dm.locator('.move-square').nth(22).click();
  await b('[data-confirm-move]');
  await b('[data-turn]');
  // The second turn is only in memory. A file and the local copy must agree.
  await dm.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith('battle:dock-keepers')) throw new Error('quota');
      return set.call(this, key, value);
    };
  });
  await b('[data-turn]');
  await b('[data-edit-timer]');
  await dm.locator('[name=effect]').fill('Скрытый огонь');
  await b('[data-save-battle]');
  for (const selector of [save, '[data-export]', '[data-import]'])
    await expect(dm.locator(selector)).toBeDisabled();
  await expect(dm.locator(status)).toContainText('напоминание');
  await b('[data-pending] button');
  await expect(dm.locator('[name=effect]')).toHaveValue('Скрытый огонь');
  await b('[data-discard-effect]');
  await expect(dm.locator('[name=effect]')).toHaveValue('');
  await dm.locator('[name=effect]').fill('Свет за ширмой');
  await b('[data-add-effect] button');
  await b('[data-save-battle]');
  await store(dm);
  await expect(dm.locator(latest)).toContainText('Ася Вереск');
  const file = dm.waitForEvent('download');
  const copy = await download(dm);
  assert.match((await file).suggestedFilename(), /^lighthouse-master-1-.*\.json$/);
  assert.equal(copy.data.battles[dock].turn, 2);
  assert.equal(copy.data.battles[dock].pieces[0].x, 2);
  assert.equal(copy.data.extras.timers[dock][0].text, 'Свет за ширмой');
  assert.equal(copy.data.last, 1);
  assert.equal(copy.data.bookmark, 0);
  assert.ok(!/Скрытый огонь|projected|ltw:offline/.test(JSON.stringify(copy)));
  await dm.close();

  const reopened = await visit(context, entry);
  await expect(reopened.locator('#heading')).toHaveText('Три одинаковых звона');
  await expect(reopened.locator('#notice')).toContainText('сохранённый бой');
  await open(reopened, true);
  await click(reopened, latest);
  await expect(reopened.locator('[data-diff]')).toContainText('Свет за ширмой');
  await click(reopened, '[data-cancel]');
  assert.deepEqual((await download(reopened)).data.battles, {});
  await click(reopened, latest);
  await layout(reopened, true);
  await reopened.locator('[data-after] select').selectOption(dock);
  await expect(reopened.locator('[data-after] [role=status]')).toContainText(
    'За ширмой · раунд 1 · Ася Вереск',
  );
  await restore(reopened);
  await expect(reopened.locator('[data-private-now]')).toContainText('Ася Вереск');
  await expect(reopened.locator('[data-roster]')).toContainText('Свет за ширмой');
  assert.equal(context.pages().length, 1);
  await click(reopened, '[data-save-battle]');
  assert.deepEqual(await download(reopened), copy);
  await click(reopened, '[data-return]');
  await expect(reopened.locator('[data-turn]')).toBeVisible();
  await dismiss(reopened);
  await open(reopened, true);
  await slot(reopened, 5);
  await open(reopened, true);
  await expect(reopened.locator(save)).toBeEnabled();
  await expect(reopened.locator(latest)).toHaveCount(0);
  await expect(reopened.locator('.backup')).not.toContainText('Свет за ширмой');
  await slot(reopened, 0);
  await open(reopened, true);
  await expect(reopened.locator(latest)).toContainText('Смотрители причала');
  await reopened.close();
  return copy;
}

async function sheet(context, entry, master) {
  const page = await visit(context, entry);
  await page.setViewportSize({ width: 390, height: 844 });
  await click(page, '#choose-hero');
  await click(page, '[data-hero=finn]');
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith('hp-finn')) {
        Storage.prototype.setItem = set;
        throw new Error('quota');
      }
      return set.call(this, key, value);
    };
  });
  await click(page, '[data-hp="-1"]');
  await expect(page.locator('[data-retry]')).toBeVisible();
  await open(page, false);
  await expect(page.locator('[data-pending]')).toContainText('Финн');
  await expect(page.locator(save)).toBeDisabled();
  await click(page, '[data-pending] button');
  await expect(page.locator('[data-retry]')).toBeFocused();
  await click(page, '[data-retry]');
  await expect(page.locator('[data-temporary]')).toBeHidden();
  await open(page, false);
  await expect(page.locator(save)).toBeEnabled();
  await expect(page.locator(latest)).toHaveCount(0);
  await layout(page);
  await store(page);
  await expect(page.locator(latest)).toContainText('30/31');
  const copy = await download(page);
  assert.ok(!/Свет за ширмой|battles|decision/.test(JSON.stringify(copy)));
  await load(page, master, false);
  await expect(page.locator('body')).not.toContainText('Свет за ширмой');
  await page.close();

  const first = await visit(context, entry);
  await expect(first.locator('h1')).toHaveText('Финн Меднолист');
  await expect(first.locator('#hero-hp')).toHaveText('30 / 31');
  await open(first, false);
  await click(first, latest);
  await layout(first, true);
  const second = await visit(context, entry);
  await click(second, '[data-hp="-1"]');
  await expect(second.locator('#hero-hp')).toHaveText('29 / 31');
  await open(second, false);
  await store(second);
  await click(first, '[data-restore]');
  await expect(first.locator(status)).toContainText('другом окне');
  await expect(first.locator(latest)).toContainText('29/31');
  await expect(first.locator('[data-resume="1"]')).toContainText('30/31');
  await dismiss(second);
  await click(second, '[data-hp="-1"]');
  await expect(second.locator('#hero-hp')).toHaveText('28 / 31');
  await open(second, false);
  await store(second);
  await click(first, save);
  await expect(first.locator(latest)).toContainText('28/31');
  await expect(first.locator('[data-resume]')).toHaveCount(2);
  await second.close();
  // An aborted local transaction must leave both earlier checkpoints usable.
  await first.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args);
      this.transaction.abort();
      return request;
    };
  });
  await click(first, save);
  await expect(first.locator(status)).toContainText('Не удалось сохранить');
  await first.reload();
  await open(first, false);
  await click(first, '[data-resume="1"]');
  await expect(first.locator('[data-next-place]')).toContainText('29/31');
  await restore(first);
  await expect(first.locator('#hero-hp')).toHaveText('29 / 31');
  await expect(first.locator('#notice')).toContainText('Копия восстановлена');
  await first.close();
  return copy;
}

async function transfer(context, entry, master, copy) {
  const page = await visit(context, entry);
  await open(page, master);
  await expect(page.locator(save)).toBeEnabled();
  await expect(page.locator(latest)).toHaveCount(0);
  await load(page, copy, true);
  await restore(page);
  await expect(page.locator(master ? '#heading' : 'h1')).toHaveText(
    master ? 'Три одинаковых звона' : 'Финн Меднолист',
  );
  await open(page, master);
  assert.deepEqual(await download(page), copy);
  await page.close();
}
export async function checkResume(browser, entry, player) {
  const options = {
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 720 },
  };
  const context = await browser.newContext(options);
  const other = await browser.newContext(options);
  const errors = [];
  for (const ctx of [context, other]) {
    ctx.setDefaultTimeout(8000);
    ctx.on('weberror', (e) => errors.push(e.error().message));
    ctx.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
  }
  try {
    const campaign = await book(context, entry);
    const heroes = await sheet(context, player, campaign);
    await transfer(other, entry, true, campaign);
    await transfer(other, player, false, heroes);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
    await other.close();
  }
}
