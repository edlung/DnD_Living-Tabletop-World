// Play the packaged, opt-in edition on ephemeral loopback ports only.
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { reloadSynced } from './verify-devices.mjs';

const click = (page, selector) => page.locator(selector).first().click();
const phase = (page, name) =>
  expect(page.locator('[data-roll-route]')).toHaveAttribute('data-phase', name, { timeout: 12000 });
const field = '[data-lan-feed]';
const secret = 'Мастерская за маяком';

function leases(createTable) {
  let time = 1000;
  const { request, allows } = createTable('local', () => time);
  const dm = { slot: 2, instance: '1'.repeat(32), ...request(true, { action: 'open', slot: 2 }) };
  const { codes } = request(true, dm);
  const join = (role, n) => ({
    ...request(false, { action: 'join', code: codes[role] }),
    instance: String(n).repeat(32),
  });
  const a = join('player', 2),
    b = join('player', 3),
    tv = join('tv', 4);
  assert.equal(join('tv', 5).error, 'screen');
  const pick = { action: 'pick', hero: 'finn', hp: 27 };
  assert.equal(request(false, { ...a, ...pick }).hero, 'finn');
  assert.equal(request(false, { ...b, ...pick }).error, 'taken');
  assert.equal(request(true, { ...dm, slot: 1 }).error, 'closed');
  assert.equal(request(false, dm).error, 'closed');
  assert.equal(request(true, a).error, 'closed');
  request(false, tv);
  const ticket = 'a'.repeat(32);
  const packet = {
    type: 'frame',
    ticket,
    frame: { kind: 'place', title: 'Гавань', art: 'harbor' },
  };
  request(false, { ...a, packets: [packet], hero: 'finn', hp: 32 });
  request(false, { ...tv, packets: [packet] });
  assert.equal(request(false, tv).view, null);
  assert.equal(
    request(true, { ...dm, packets: [{ ...packet, frame: { ...packet.frame, dc: 10 } }] })
      .players[0].hp,
    31, // Neither a seat claim nor a heartbeat can set health.
  );
  assert.equal(request(false, tv).view, null);
  request(true, { ...dm, packets: [packet] });
  assert.equal(request(false, tv).view.frame.title, 'Гавань');
  assert.equal(allows(ticket, 'art/place-harbor.webp'), true);
  assert.equal(allows(ticket, 'art/place-orchard.webp'), false);
  for (const role of [b, tv]) {
    const response = request(false, role);
    for (const k of ['hp', 'players', 'codes', 'token', 'slot']) assert.ok(!(k in response));
  }
  time += 6000;
  assert.equal(allows(ticket, 'art/place-harbor.webp'), false);
  assert.equal(request(false, a).error, 'waiting');
  assert.equal(request(true, dm).players[0].online, false);
  assert.equal(request(false, { ...b, ...pick }).error, 'taken');
  // Keep the owner and a second sheet present while the first sleeps.
  for (let i = 0; i < 60; i++) {
    time += 5000;
    request(true, dm);
    request(false, b);
  }
  assert.equal(request(false, a).error, 'closed');
  assert.equal(request(false, { ...b, ...pick }).hero, 'finn');
  const clone = { ...b, instance: '7'.repeat(32) };
  assert.equal(request(false, { ...clone, attach: true }).hero, 'finn');
  assert.equal(request(false, { ...b, action: 'leave' }).error, 'closed');
  assert.equal(request(false, clone).hero, 'finn');
  assert.ok(request(true, { ...dm, action: 'drop', target: 'finn' }).players.length === 0);
  assert.equal(request(false, clone).error, 'closed');
  time += 120001;
  assert.equal(request(true, dm).error, 'closed');
  assert.equal(join('player', 6).error, 'closed');
}

async function isolation(table) {
  const guest = table.guest;
  const names = [
    'index.html',
    'data/dm-book.js',
    'data/cast.generated.js',
    'book.js',
    'lan-host.js',
    'lighthouse.mjs',
    'lan-room.mjs',
    'lan-files.json',
    'art/place-harbor.webp',
    'art/book-1.webp',
  ];
  for (const name of names) assert.equal((await fetch(guest + name)).status, 404, name);
  assert.equal((await fetch(new URL('/index.html', table.book))).status, 404);
  const headers = { 'Content-Type': 'application/json' };
  const body = JSON.stringify({ action: 'open', slot: 0 });
  assert.equal((await fetch(guest + 'link', { method: 'POST', headers, body })).status, 403);
  const guestOpen = await fetch(guest + 'link', {
    method: 'POST',
    headers: { ...headers, Origin: new URL(guest).origin },
    body,
  });
  assert.deepEqual(await guestOpen.json(), { error: 'closed' });
}

async function rolls(dm, p, q, tv) {
  const b = (s) => click(dm, s);
  await dm.keyboard.press('ArrowRight');
  await b('[data-action=guide]');
  await b('.guide-tools [data-dice]');
  await p.getByText('Навыки', { exact: true }).click();
  await click(p, '[data-skill=perception]');
  await expect(p.locator('[data-roll-route]')).toHaveText('Только я');
  await expect(tv.locator('#throw')).toBeHidden();
  await expect(dm.locator('[data-public-check]')).toHaveCount(0);
  await click(p, '.end-throw');
  async function publish(page) {
    await click(page, '#dice-open');
    await page.locator('[name=skill]').selectOption('perception');
    await page.getByLabel('Всем на ТВ').check();
    await page.locator('[name=duration]').selectOption('15000');
    await click(page, '#roll-form [type=submit]');
  }
  await publish(p);
  await phase(p, 'visible');
  const total = await p.locator('[data-roll-result]').getAttribute('data-total');
  assert.ok(total);
  await expect(tv.locator('[data-roll-result]')).toHaveAttribute('data-total', total);
  await expect(q.locator(field)).toContainText('Внимательность · ' + total);
  await b('[data-public-check]');
  await expect(dm.locator('[name=total]')).toHaveValue(total);
  await publish(q);
  await phase(q, 'queued');
  await b('[data-dismiss]');
  await b('[data-dismiss]');
  await b('[data-action=cast]');
  await b('[data-idle]');
  await expect(tv.locator('#throw')).toBeHidden();
  await phase(p, 'cancelled');
  await phase(q, 'cancelled');
  await expect(q.locator(field)).toContainText('выбирает');
  await click(q, '.end-throw');
}

async function game(dm, p, q, z, tv, table) {
  const b = (s) => click(dm, s),
    panel = (s) => dm.locator(s);
  await dm.goto(table.book);
  await b('[data-action=start]');
  await b('[data-numbers] [data-party="2"]');
  await panel('[data-new-party] input').fill(secret);
  await b('[data-new-party] button');
  await b('[data-devices]');
  await b('[data-sharing]');
  const codes = {};
  for (const role of ['player', 'tv']) {
    codes[role] = await panel('[data-code=' + role + ']').innerText();
    assert.match(codes[role], /^\d{6}$/);
  }
  assert.notEqual(codes.player, codes.tv);
  await expect(panel('.lan-codes svg')).toHaveCount(2);
  await expect(panel('[data-guest-url]')).toHaveText(table.guest);
  await expect(panel('[data-lan-status]')).toContainText('№3');
  const join = async (page, role) => {
    await page.goto(table.guest + '#' + codes[role]);
    await page.waitForURL(table.guest + role + '.html');
  };
  await p.goto(table.guest);
  await p.locator('input').fill('000000');
  await click(p, '[type=submit]');
  await expect(p.locator('[role=status]')).toContainText('Код не подошёл');
  await p.locator('input').fill(codes.player);
  await click(p, '[type=submit]');
  await p.waitForURL(table.guest + 'player.html');
  await expect(p.locator('#sheet-connection')).toContainText('№3 · С мастером');
  await click(p, '[data-hero=asya]');
  await click(p, '#dice-open');
  await expect(p.getByLabel('Всем на ТВ')).toBeDisabled();
  await click(p, '[data-dismiss]');
  await Promise.all([join(q, 'player'), join(z, 'player'), join(tv, 'tv')]);
  await expect(q.locator('[data-hero=asya]')).toBeDisabled();
  await click(q, '[data-hero=tess]');
  await click(z, '[data-hero=finn]');
  const connected = () =>
    expect(panel('[data-member] small').filter({ hasText: 'На связи' })).toHaveCount(4);
  await connected();
  await click(z, '[data-hp="-1"]');
  await expect(panel('[data-member=finn]')).toContainText('30 / 31');
  await b('[data-dismiss]');
  await b('[data-action=desk]');
  await expect(panel('[data-live-hero=finn]')).toContainText('30 / 31');
  await b('[data-sync-heroes]');
  await b('[data-pull-health]');
  await expect(panel('[name=hp-finn]')).toHaveValue('30');
  await b('[data-dismiss]');
  await b('[data-action=cast]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await b('[data-project]');
  await expect(tv.locator('#frame')).toContainText('Гавань');
  await expect(q.locator(field)).toContainText('Гавань');
  const art = await tv.locator('.frame-place img').first().getAttribute('src');
  assert.match(art, /^shown\//);
  assert.equal((await fetch(table.guest + art)).status, 200);
  await b('[data-dismiss]');
  await rolls(dm, p, q, tv);
  assert.equal((await fetch(table.guest + art)).status, 404);
  await b('[data-kind=map]');
  await b('[data-project]');
  await expect(tv.locator('.frame-map')).toHaveAttribute('data-zoom', '1');
  await b('[data-in]');
  await panel('#cast-preview .frame-map').press('ArrowRight');
  await click(q, field);
  for (const a of [tv, q]) {
    await expect(a.locator('.frame-map')).toHaveAttribute('data-zoom', '2');
    await expect(a.locator('.map-spot')).toBeVisible();
  }
  await b('[data-kind=battle]');
  await expect(q.locator('.frame-map')).toBeVisible();
  await b('[data-project]');
  await expect(panel('[data-remote-hp=finn]')).toHaveText('30 / 31');
  await b('[data-turn]');
  await expect(q.locator('.lan-cells [aria-current=true]')).toContainText('Тэс');
  await expect(tv.locator('.battle-view')).toContainText('Тэс');
  await q.route('**/link', (r) => r.abort());
  await expect(q.locator(field)).toContainText('Нет связи');
  await expect(q.locator('.battle-view')).toHaveCount(0);
  await b('[data-turn]');
  await q.unroute('**/link');
  await expect(q.locator('#sheet-connection')).toContainText('С мастером');
  const current = await panel('#cast-preview .battle-token.active img').getAttribute('alt');
  await expect(q.locator('.lan-cells [aria-current=true]')).toContainText(current);
  await reloadSynced(tv);
  await expect(tv.locator('.battle-token.active')).toHaveAttribute('title', current);
  // Keep the control panel open across an actual interruption. The receiver
  // can look correct even while all the master's combat controls are absent.
  await dm.route('**/link', (r) => r.abort());
  await expect(panel('[data-private-battle]')).toBeVisible();
  await dm.unroute('**/link');
  await expect(panel('[data-turn]')).toBeVisible();
  await expect(panel('[data-remote-hp=finn]')).toHaveText('30 / 31');
  await reloadSynced(z);
  await expect(z.locator(field)).toContainText(current);
  await expect(z.locator('#hero-hp')).toHaveText('30 / 31');
  await reloadSynced(dm);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await connected();
  await expect(tv.locator('.battle-token.active')).toHaveAttribute('title', current);
  await b('[data-dismiss]');
  await b('[data-action=cast]');
  await b('[data-live-battle]');
  await dm.route('**/link', (r) => r.abort());
  await expect(panel('[data-private-battle]')).toBeVisible();
  await b('[data-private-battle]');
  await b('[data-turn]');
  await dm.unroute('**/link');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await expect(q.locator(field)).toContainText('выбирает');
  await expect(panel('[data-turn]')).toHaveAttribute('data-live', 'false');
  await b('[data-dismiss]');
  await b('[data-action=desk]');
  await b('[data-devices]');
  dm.once('dialog', (dialog) => dialog.accept());
  await b('[data-release=tess]');
  await expect(q.locator(field)).toContainText('закрыт');
  dm.once('dialog', (dialog) => dialog.accept());
  await b('[data-sharing]');
  await expect(tv.locator('[data-join-again]')).toBeVisible();
  await expect(z.locator(field)).toContainText('закрыт');
  await z.goto(table.guest + '#' + codes.player);
  await expect(z.locator('[role=status]')).toContainText('закрыт');
}

export async function checkLan(browser, entry) {
  const { launch } = await import(new URL('lighthouse.mjs', entry).href);
  const { createTable } = await import(new URL('lan-room.mjs', entry).href);
  leases(createTable);
  const table = await launch(),
    contexts = [],
    errors = [];
  async function device(width, height) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
      locale: 'ru-RU',
    });
    contexts.push(ctx);
    ctx.setDefaultTimeout(10000);
    ctx.on('weberror', (e) => errors.push(e.error().message));
    await ctx.route('**/*', (r) => {
      const url = r.request().url();
      if (url.startsWith('http://127.0.0.1:')) return r.continue();
      errors.push('external request');
      return r.abort();
    });
    const page = await ctx.newPage();
    if (contexts.length > 1)
      page.on('response', async (r) => {
        if (r.url().endsWith('/link')) {
          const text = await r.text().catch(() => null);
          if (text?.includes(secret) || text?.includes('"codes"') || text?.includes('"players"'))
            errors.push('private data in guest response');
        }
      });
    return page;
  }
  try {
    await isolation(table);
    const dm = await device(1280, 800),
      p = await device(390, 844),
      q = await device(360, 740),
      z = await device(320, 568),
      tv = await device(1280, 720);
    await game(dm, p, q, z, tv, table);
    assert.deepEqual(errors, []);
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
    table.close();
  }
}
