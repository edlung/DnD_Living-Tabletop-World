/* global window, document, history -- Isolated offline pages. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open as backups } from './verify-backup.mjs';

const click = (page, selector) => page.locator(selector).click();
const close = (page) => click(page, '[data-dismiss]');
const start = '[data-action=start]';
const submit = '[data-new-party] button';
const status = '#sheet-connection';
const number = (n) => '[data-numbers] [data-party="' + (n - 1) + '"]';
const hero = (key) => '[data-hero=' + key + ']';
const secret = 'Север <img src=x> · только в книге';
async function visit(context, url) {
  const p = await context.newPage();
  await p.goto(url.href);
  await p.evaluate(() => document.fonts.ready);
  return p;
}
async function dimensions(p, controls) {
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [480, 320],
    [568, 320],
    [844, 390],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height });
    const issues = await p.evaluate((selectors) => {
      const panel = document.querySelector('#panel');
      const problems = [];
      for (const e of [panel, ...panel.querySelectorAll(selectors)]) {
        const r = e.getBoundingClientRect();
        if (
          e.scrollWidth > e.clientWidth + 1 ||
          (e.matches('.player-desk [data-numbers] button, [data-hero]') &&
            (r.bottom > panel.getBoundingClientRect().bottom + 1 ||
              r.top < panel.querySelector('.panel-head').getBoundingClientRect().bottom - 1)) ||
          r.width < 43.9 ||
          r.height < 43.9 ||
          r.left < 0 ||
          r.right > window.innerWidth + 1
        )
          problems.push([
            e.tagName,
            e.className,
            r.x,
            r.y,
            r.width,
            r.height,
            e.scrollWidth,
            e.clientWidth,
          ]);
      }
      return problems;
    }, controls);
    assert.deepEqual(issues, [], width + '×' + height + ' ' + JSON.stringify(issues));
  }
}

async function firstGame(context, entry) {
  const dm = await visit(context, entry);
  const b = (s) => click(dm, s);
  await b(start);
  await expect(dm.locator(submit)).toHaveText('Начать партию №1');
  await dimensions(dm, '[data-numbers] button,[data-new-party] input,[data-new-party] button');
  await b(number(3));
  await expect(dm.locator(submit)).toHaveText('Начать партию №3');
  await dm.locator('[data-new-party] input').fill(secret);
  await b(submit);
  await expect(dm.locator('[data-begin]')).toBeVisible();
  await expect(dm.locator('#panel-title')).toContainText('№3');
  await expect(dm.locator('.welcome h3')).toHaveText(secret);
  await expect(dm.locator('.welcome img')).toHaveCount(3);
  assert.equal(context.pages().length, 1);
  await dm.evaluate(() => {
    const open = window.open;
    window.open = () => {
      window.open = open;
      return null;
    };
  });
  await b('[data-player]');
  await expect(dm.locator('[data-invite-hint]')).toContainText('всплывающие окна');
  const popup = dm.waitForEvent('popup');
  await b('[data-player]');
  const sheet = await popup;
  await expect(sheet.locator(status)).toHaveText('№3 · С мастером');
  await expect(dm.locator('[data-player]')).toContainText('подключён');
  assert(!sheet.url().includes(encodeURIComponent(secret)));
  await click(sheet, '#choose-hero');
  await expect(sheet.locator('.party-strip strong')).toHaveText('Партия 3 · С мастером');
  await expect(sheet.locator('body')).not.toContainText(secret);
  await expect(sheet.locator('[data-switch]')).toBeHidden();
  await expect(sheet.locator('[data-hero][aria-current]')).toHaveCount(0);
  await click(sheet, hero('tess'));
  await b('[data-begin]');
  await expect(dm.locator('.read-aloud')).not.toBeEmpty();
  await close(dm);
  await b(start);
  await expect(dm.locator('[data-limit]')).toContainText('закройте');
  await expect(dm.locator(submit)).toBeDisabled();
  await dm.reload();
  await b('[data-action=desk]');
  await expect(dm.locator('[data-player]')).toContainText('подключён');
  await b('[data-player]');
  assert.equal(context.pages().length, 2);
  await expect(sheet.locator('h1')).toContainText('Тэс');
  await sheet.setViewportSize({ width: 320, height: 480 });
  await click(sheet, '#choose-hero');
  await dm.close();
  await expect(sheet.locator(status)).toHaveText('№3 · Связь потеряна');
  await expect(sheet.locator('[data-alone]')).toBeVisible();
  await dimensions(sheet, '.party-strip button:not([hidden]), [data-hero]');
  await close(sheet);
  await click(sheet, '#dice-open');
  await expect(sheet.locator('#roll-form [value=table]')).toBeDisabled();
  await expect(sheet.locator('.form-note')).toContainText('прервалась');
  await close(sheet);
  await click(sheet, '#choose-hero');
  await click(sheet, '[data-alone]');
  await expect(sheet.locator(status)).toHaveText('№3 · Отдельно');
  await expect(sheet.locator(hero('tess'))).toHaveAttribute('aria-current', 'true');
  assert.equal(new URL(sheet.url()).hash, '');
  await click(sheet, '[data-switch]');
  await click(sheet, number(1));
  await expect
    .poll(async () =>
      sheet
        .locator(status)
        .innerText()
        .catch(() => ''),
    )
    .toContain('Отдельно');
  // A file: receiver may lose permission to reload when its opener exits.
  await expect(sheet.locator('.party-strip strong, [data-problem]:not(:empty)')).toBeVisible();
  if (await sheet.locator('[data-problem]').count()) {
    await expect(sheet.locator('[data-problem]')).toContainText('player.html');
    await expect(sheet.locator(number(1))).toBeEnabled();
    assert.equal(await sheet.evaluate(() => history.state['ltw:offline:tables:sheet:selected']), 2);
    const fresh = await visit(context, new URL('player.html', entry));
    await expect(fresh.locator(status)).toHaveText('№1 · Отдельно');
  } else await expect(sheet.locator(status)).toHaveText('№1 · Отдельно');
}

async function profiles(context, entry) {
  const dm = await visit(context, entry);
  const b = (s) => click(dm, s);
  // A checkpoint at the opening scene protects an otherwise blank number.
  await backups(dm, true);
  await b('[data-save-here]');
  await expect(dm.locator('[data-resume="0"]')).toBeVisible();
  await close(dm);
  await dm.keyboard.press('n');
  await expect(dm.locator(number(1))).toContainText('копия');
  await expect(dm.locator(submit)).toContainText('№2');
  await close(dm);
  await b('[data-action=next]');
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  await b('[data-action=desk]');
  await dm.locator('[data-decision] textarea').fill('Только в журнале');
  await b('[data-start]');
  await expect(dm.locator('[data-limit]')).toContainText('журнал');
  await expect(dm.locator(submit)).toBeDisabled();
  await b('[data-manage]');
  await b('[data-pending] button');
  await expect(dm.locator('#note')).toHaveValue('Только в журнале');
  await close(dm);
  await dm.reload();
  await b(start);
  await expect(dm.locator(submit)).toBeDisabled();
  await close(dm);
  await b('[data-action=desk]');
  await b('[data-decision] button[type=submit]');
  await expect(dm.locator('[data-decision] .save-status')).toContainText(/охранен|охранён/);
  await b('[data-start]');
  await expect(dm.locator(submit)).toContainText('№2');
  // A second window claimed the proposed number after the list was drawn.
  await dm.evaluate(() => localStorage.setItem('ltw:offline:tables:book:name:1', 'Уже заняли'));
  await b(submit);
  await expect(dm.locator('[data-problem]')).toContainText('уже занят');
  await expect(dm.locator(submit)).toContainText('№3');
  await expect(dm.locator(number(2))).toContainText('Уже заняли');
  await dm.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith('book:name:2')) {
        Storage.prototype.setItem = set;
        throw new Error('quota');
      }
      return set.call(this, k, v);
    };
  });
  await b(submit);
  await expect(dm.locator('[data-problem]')).toContainText('Браузер');
  assert.equal(await dm.evaluate(() => history.state['ltw:offline:tables:book:selected']), 0);
  await dm.locator('[data-new-party] input').fill('Ж'.repeat(40));
  await b(submit);
  await expect(dm.locator('[data-begin]')).toBeVisible();
  await close(dm);
  await b('[data-action=desk]');
  await dimensions(dm, '[data-start]');
  await expect(dm.locator('[data-dismiss]')).toBeInViewport();
  await expect(dm.locator('h1')).toHaveText('Ваш стол на празднике');
  await close(dm);
  await dm.evaluate(() => {
    sessionStorage.setItem(window.TableSlots.battle('dock-keepers', 3), '{}');
    history.replaceState({ ...history.state, 'ltw:offline:initiative:1:group4': '{}' }, '');
    localStorage.setItem(window.AtTable.storageKey('world', 5), '{}');
  });
  await b(start);
  await expect(dm.locator('[data-new-hint]')).toContainText('Все шесть');
  await expect(dm.locator(submit)).toBeHidden();
  await b(number(1));
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  await b('[data-action=desk]');
  await expect(dm.locator('[data-decision] textarea')).toHaveValue('Только в журнале');
}

async function onPhone(context, entry) {
  const p = await visit(context, entry);
  await p.setViewportSize({ width: 390, height: 844 });
  const tap = (s) => p.locator(s).tap();
  await expect(p.locator(status)).toHaveText('№1 · Отдельно');
  await p.getByRole('button', { name: 'Выбрать героя', exact: true }).tap();
  await expect(p.locator('[data-hero][aria-current]')).toHaveCount(0);
  await expect(p.locator('.strength')).toHaveText([
    /Атлетика \+5/,
    /Скрытность \+7/,
    /Медицина \+5/,
  ]);
  await dimensions(p, '[data-hero],[data-switch]');
  await tap(hero('finn'));
  await tap('[data-hp="-1"]');
  await expect(p.locator('#hero-hp')).toHaveText('30 / 31');
  await p.getByRole('button', { name: 'Сменить героя', exact: true }).tap();
  await expect(p.locator(hero('finn'))).toContainText('30/31');
  await tap('[data-switch]');
  await expect(p.locator(number(2))).toBeEnabled();
  await dimensions(p, '[data-numbers] button');
  await p.setViewportSize({ width: 320, height: 480 });
  await tap(number(2));
  await expect(p.locator('.party-strip strong')).toContainText('Партия 2');
  await expect(p.locator('[data-hero][aria-current]')).toHaveCount(0);
  await tap(hero('asya'));
  await p.reload();
  await tap('#choose-hero');
  await expect(p.locator(hero('asya'))).toHaveAttribute('aria-current', 'true');
  await tap('[data-switch]');
  await tap(number(1));
  await expect(p.locator(hero('finn'))).toHaveAttribute('aria-current', 'true');
  await tap(hero('finn'));
  await expect(p.locator('#hero-hp')).toHaveText('30 / 31');
  await tap('[data-phone-notes]');
  await p.locator('[data-personal-notes] textarea').fill('Записка Финна');
  await close(p);
  await tap('#choose-hero');
  await tap('[data-switch]');
  await expect(p.locator('[data-limit]')).toContainText('заметк');
  await expect(p.locator(number(2))).toBeDisabled();
}

export async function checkStart(browser, entry, playerEntry) {
  const errors = [];
  for (const scenario of [firstGame, profiles, onPhone]) {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: 'reduce',
      hasTouch: scenario === onPhone,
      viewport: { width: 1280, height: 720 },
    });
    context.setDefaultTimeout(5500);
    context.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    context.on('page', (p) => {
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('websocket', (s) => errors.push(s.url()));
    });
    try {
      await scenario(context, scenario === onPhone ? playerEntry : entry);
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(errors, []);
}
