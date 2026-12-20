// Isolate each browser profile and keep the relay on loopback only.
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

// Test reopening a synchronized client between polls. WebKit can report an
// access-control error when navigation tears down a pending loopback fetch.
// Keep separate offline and interrupted-request checks for actual link loss.
export async function reloadSynced(page) {
  const link = (response) => response.url().endsWith('/link') && response.ok();
  const before = await page.waitForResponse(link);
  assert.equal(await before.finished(), null);
  await page.reload();
  const after = await page.waitForResponse(link);
  assert.equal(await after.finished(), null);
}

export async function withDevices(launch, browser, secrets, run) {
  const table = await launch(),
    contexts = [],
    errors = [];
  async function device(width, height, offline = false) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      offline,
      reducedMotion: 'reduce',
      hasTouch: width <= 400,
      locale: 'ru-RU',
    });
    contexts.push(ctx);
    ctx.setDefaultTimeout(10000);
    ctx.on('weberror', (e) => errors.push(e.error().message));
    if (!offline)
      await ctx.route('**/*', (r) => {
        if (r.request().url().startsWith('http://127.0.0.1:')) return r.continue();
        errors.push('external');
        return r.abort();
      });
    const page = await ctx.newPage();
    page.on('request', (r) => {
      if (r.url().endsWith('/link') && secrets.some((marker) => r.postData()?.includes(marker)))
        errors.push('private text sent');
    });
    return page;
  }
  try {
    const dm = await device(1280, 800),
      p = await device(390, 844),
      q = await device(320, 568),
      tv = await device(1280, 720);
    await run({ dm, p, q, tv, table, device });
    assert.deepEqual(errors, []);
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
    table.close();
  }
}

const click = (x, s) => x.locator(s).first().click();
export const openField = async (x) => {
  for (const s of ['[data-action=cast]', '[data-kind=battle]', '[data-private-battle]'])
    await click(x, s);
};
export async function connectBattle({ dm, p, q, tv, table }) {
  const b = (s) => click(dm, s);
  await dm.goto(table.book);
  await b('[data-action=desk]');
  await b('[data-devices]');
  await b('[data-sharing]');
  const code = await dm.locator('[data-code=player]').innerText(),
    screen = await dm.locator('[data-code=tv]').innerText();
  const join = async (x, c) => {
    await x.goto(table.guest + '#' + c);
    await x.waitForURL('**/*.html');
  };
  await Promise.all([join(p, code), join(q, code), join(tv, screen)]);
  await click(p, '[data-hero=asya]');
  await click(q, '[data-hero=finn]');
  await expect(dm.locator('[data-member=finn]')).toContainText('На связи');
  await b('[data-lan-back]');
  await b('[data-dismiss]');
  await openField(dm);
}
