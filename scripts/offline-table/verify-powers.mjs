/* global document, innerWidth -- isolated browser layouts. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { open, download, load } from './verify-backup.mjs';
import { reloadSynced, withDevices } from './verify-devices.mjs';

const click = (p, s) => p.locator(s).first().click();
const close = (p) => click(p, '[data-dismiss]');
const powers = (p) => click(p, '[data-phone-powers]');
const card = (p, i) => p.locator('[data-power="' + i + '"]');
const use = (p, i) => card(p, i).locator('[data-use]').click();
const count = (p, i, value) =>
  expect(card(p, i).locator('output')).toHaveText(value, { timeout: 9000 });
const ready = (p) => expect(p.locator('[data-add-power]')).toBeEnabled({ timeout: 9000 });
const title = 'Роса <моря>';
const secret = 'Личный приём';
const rest = (p, duration) => click(p, '[data-rest=' + duration + ']');
const confirm = (p) => click(p, '[data-confirm-rest]');
const tap = (index, version) => ({ type: 'power', op: 'use', index, version, spell: null });

function protocol() {
  const rules = globalThis.TradeRules;
  const initial = rules.fresh(Object.fromEntries(rules.seats.map((k) => [k, { keepsake: k }])));
  const ticket = 'a'.repeat(32);
  const { next } = rules.change(initial, 'finn', tap(1, 0), ticket);
  assert.ok(!initial.powers);
  assert.equal(next.bags.finn.version, 0);
  assert.equal(next.powers.finn.rows[1].left, 0);
  assert.equal(rules.change(next, 'finn', tap(1, 0), ticket).next, next);
  assert.equal(rules.change(next, 'finn', tap(1, 0)).error, 'changed');
  assert.equal(rules.change(next, 'finn', tap(1, 1)).error, 'spent');
  const recover = { type: 'power', op: 'rest', all: true, kind: 'short', versions: [1, 0, 0] };
  for (const command of [
    recover,
    { ...tap(0, 0), hero: 'finn' },
    { ...tap(0, 0), notes: secret },
  ]) {
    assert.equal(rules.command(command), false);
    assert.equal(rules.change(next, 'asya', command, ticket).error, 'invalid');
  }
  const later = rules.change(next, 'asya', tap(0, 0), ticket).next;
  assert.equal(rules.change(later, 'finn', recover).error, 'changed');
  assert.equal(later.powers.finn.rows[1].left, 0);
  assert.deepEqual(rules.view(later, 'tess').powers, globalThis.PowerRules.initial('tess'));
  const row = { ...next.powers.finn.rows[0], max: 900 };
  assert.equal(
    rules.change(
      next,
      'finn',
      { type: 'power', op: 'save', version: 1, index: 0, row },
      'b'.repeat(32),
    ).error,
    'power',
  );
}
async function fits(p) {
  await p.evaluate(() => document.fonts.ready);
  const errors = await p.evaluate(() => {
    const panel = document.querySelector('#panel');
    const sizes = [...panel.querySelectorAll('.powers button,.powers select,.powers input')]
      .filter((b) => b.offsetWidth && (b.offsetWidth < 44 || b.offsetHeight < 44))
      .map((b) => b.outerHTML.slice(0, 85));
    if (
      panel.scrollWidth > panel.clientWidth + 1 ||
      document.documentElement.scrollWidth > innerWidth + 1
    )
      sizes.push('overflow');
    return sizes;
  });
  assert.deepEqual(errors, []);
}
async function restore(p, data) {
  await load(p, data, true);
  await Promise.all([p.waitForEvent('load'), click(p, '[data-restore]')]);
}
async function separate(p, entry) {
  await p.goto(entry.href);
  await powers(p);
  await use(p, 0);
  await count(p, 0, '1 / 2');
  await click(p, '[data-undo-power]');
  await count(p, 0, '2 / 2');
  await click(p, '[data-add-power]');
  await p.fill('[data-power-form] [name=title]', title);
  await p.selectOption('[data-power-form] [name=rest]', 'manual');
  await p.fill('[data-power-form] [name=max]', '3');
  await p.fill('[data-power-form] [name=left]', '4');
  await click(p, '[data-submit]');
  await expect(p.locator('[data-power-status]')).toContainText('предел');
  await p.fill('[data-power-form] [name=left]', '0');
  await fits(p);
  await click(p, '[data-submit]');
  await count(p, 3, '0 / 3');
  await use(p, 1);
  await count(p, 1, '3 / 4');
  await rest(p, 'short');
  await expect(p.locator('[data-confirm-rest]')).toBeDisabled();
  await click(p, '[data-cancel]');
  await close(p);
  await open(p, false);
  const saved = await download(p);
  assert.equal(saved.version, 8);
  const bad = structuredClone(saved);
  bad.data.extras.sheetPowers.asya.rows[1].left = 5;
  await load(p, bad, false);
  await restore(p, saved);
  await powers(p);
  await count(p, 1, '3 / 4');
  await rest(p, 'long');
  await confirm(p);
  await count(p, 1, '4 / 4');
  await count(p, 3, '0 / 3');
  await card(p, 3).locator('[data-edit]').click();
  await p.fill('[data-power-form] [name=left]', '2');
  await click(p, '[data-submit]');
  await count(p, 3, '2 / 3');
  await p.setViewportSize({ width: 568, height: 320 });
  await fits(p);
}
async function connected({ dm, p, q, tv, device, table }, entry) {
  const b = (s) => click(dm, s);
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await dm.locator('[data-code=player]').innerText();
  const screen = await dm.locator('[data-code=tv]').innerText();
  await Promise.all([
    p.goto(table.guest + '#' + code),
    q.goto(table.guest + '#' + code),
    tv.goto(table.guest + '#' + screen),
  ]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await b('[data-lan-back]');
  await b('[data-mode=powers]');
  await Promise.all([powers(p), powers(q)]);
  await expect(p.locator('[data-rest]')).toHaveCount(0);
  await count(q, 0, '2 / 2');
  await fits(q);
  await fits(p);
  // Drop the acknowledgement after accepting the command. Reconnect without replay.
  let lost = false;
  await q.route('**/link', async (route) => {
    if (!lost && route.request().postDataJSON().action === 'trade') {
      await route.fetch();
      lost = true;
    }
    return lost ? route.abort() : route.continue();
  });
  await use(q, 0);
  await expect(q.locator('[data-power-state]')).toContainText('Нет связи');
  await expect(card(q, 0).locator('[data-use]')).toBeDisabled();
  await count(dm, 0, '1 / 2');
  await q.unroute('**/link');
  await count(q, 0, '1 / 2');
  await ready(q);
  await expect(q.locator('[data-power-history] li')).toHaveCount(1);
  await use(dm, 0);
  await count(q, 0, '0 / 2');
  await expect(card(q, 0).locator('[data-use]')).toBeDisabled();
  await use(q, 1);
  await count(dm, 1, '0 / 1');
  await rest(dm, 'short');
  await b('[data-scope=all]');
  await use(p, 0);
  await count(p, 0, '1 / 2');
  await expect(dm.locator('[data-confirm-rest]')).toBeDisabled();
  await expect(dm.locator('[data-power-status]')).toContainText('изменились');
  await b('[data-cancel]');
  await rest(dm, 'short');
  await expect(dm.locator('[data-recovery]')).toContainText('Второе дыхание · 0 → 1');
  await confirm(dm);
  await count(q, 0, '1 / 2');
  await count(q, 1, '1 / 1');
  await count(p, 0, '1 / 2');
  await b('[data-owner-power=asya]');
  await card(p, 1).locator('select').selectOption('Обнаружение магии');
  await use(p, 1);
  await expect(dm.locator('[data-latest]')).toContainText('Обнаружение магии');
  await count(dm, 1, '3 / 4');
  await expect(q.locator('.powers')).not.toContainText('Обнаружение');
  await expect(tv.locator('body')).not.toContainText(/Обнаружение магии|Второе дыхание/);
  await rest(dm, 'long');
  await b('[data-scope=all]');
  await confirm(dm);
  await count(p, 1, '4 / 4');
  await count(p, 0, '2 / 2');
  await count(q, 0, '2 / 2');
  await dm.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith(':inventory')) {
        Storage.prototype.setItem = original;
        throw new Error('quota');
      }
      return original.call(this, k, v);
    };
  });
  await use(p, 2);
  await expect(p.locator('[data-power-status]')).toContainText('не сохранила');
  await count(p, 2, '2 / 2');
  await count(dm, 2, '2 / 2');
  await b('[data-owner-power=tess]');
  await use(dm, 0);
  await expect(dm.locator('[data-latest]')).toContainText('Скрытая атака');
  await close(dm);
  await b('[data-action=cast]');
  await b('[data-kind=battle]');
  await b('[data-private-battle]');
  const turn = dm.locator('[data-combatant][aria-current=step]');
  const before = await turn.getAttribute('data-combatant');
  await b('[data-fight-powers]');
  await b('[data-owner-power=asya]');
  await expect(card(dm, 2).locator('[data-use]')).toBeDisabled();
  await card(dm, 2).locator('[data-spell]').selectOption('Другое заклинание');
  // Even "other" now requires a legal cast. A simple debit is still available outside combat.
  await expect(card(dm, 2).locator('[data-use]')).toBeDisabled();
  await count(p, 2, '2 / 2');
  await b('.fight-powers .icon-button');
  await expect(turn).toHaveAttribute('data-combatant', before);
  await close(dm);
  await b('[data-action=desk]');
  await b('[data-mode=powers]');
  await b('[data-owner-power=asya]');
  await card(dm, 2).locator('[data-spell]').selectOption('Другое заклинание');
  await use(dm, 2);
  await count(p, 2, '1 / 2');
  await reloadSynced(p);
  await powers(p);
  await count(p, 2, '1 / 2');
  await close(dm);
  await open(dm, true);
  const saved = await download(dm);
  assert.equal(saved.version, 32);
  const other = await device(1024, 720, true);
  await other.goto(entry.href);
  await open(other, true);
  await restore(other, saved);
  const check = async (n) => {
    await click(other, '[data-action=desk]');
    await click(other, '[data-mode=powers]');
    await click(other, '[data-owner-power=asya]');
    await count(other, 2, n);
  };
  await check('1 / 2');
  await close(other);
  await open(other, true);
  const old = structuredClone(saved);
  delete old.data.extras.inventory.powers.asya.magic;
  old.version = 8;
  await restore(other, old);
  await check('1 / 2');
  await close(other);
  await open(other, true);
  delete old.data.extras.inventory.powers;
  old.version = 7;
  await restore(other, old);
  await check('2 / 2');
}
export async function checkPowers(browser, entry, playerEntry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  protocol();
  await withDevices(launch, browser, [secret], async (devices) => {
    await separate(await devices.device(320, 568, true), playerEntry);
    await connected(devices, entry);
  });
}
