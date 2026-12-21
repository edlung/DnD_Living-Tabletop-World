// Explicit release check only. No credentials, saved browser profiles or live game rooms.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium, webkit, expect } from '@playwright/test';
import files from '../../editions/files.json' with { type: 'json' };
import { showPlace } from './verify-stage.mjs';

const site = 'https://ltw.vardahei.tech/lighthouse/';
const build = new URL('../../editions/lighthouse/', import.meta.url);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

// The local network launcher's QR library is not part of the web edition. Compare the rest. A missing file can return the shelf HTML with HTTP 200.
const assets = [...files.master, ...files.player].filter(
  (name) => /\.(html|js|css|webp|woff2|wav)$/.test(name) && !name.startsWith('runtime/lan-qr'),
);
async function checkFiles(queue) {
  for (const name of queue) {
    const response = await fetch(new URL(name, site), {
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    });
    assert.equal(response.status, 200, name);
    const actual = digest(new Uint8Array(await response.arrayBuffer()));
    const expected = digest(await readFile(new URL(name, build)));
    assert.equal(actual, expected, 'VPS file differs from the tested build: ' + name);
  }
}

async function checkScreens(engine) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 940 },
      reducedMotion: 'reduce',
    });
    const errors = [];
    context.on('page', (page) => page.on('pageerror', (error) => errors.push(error.message)));
    context.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
    });
    const dm = await context.newPage();
    await dm.goto(site + 'index.html');
    await expect(dm.getByRole('heading', { name: 'Ваш стол на празднике' })).toBeVisible();
    const [tv] = await Promise.all([dm.waitForEvent('popup'), showPlace(dm)]);
    await expect(tv.locator('#frame')).toContainText('Фонарная Гавань', { timeout: 15000 });
    await dm.getByRole('button', { name: 'Следующая сцена' }).click();
    await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
    await expect(tv.locator('#frame')).toContainText('Фонарная Гавань');

    const phone = await context.newPage();
    await phone.setViewportSize({ width: 375, height: 812 });
    await phone.goto(site + 'player.html');
    await phone.getByRole('button', { name: 'Кубики', exact: true }).click();
    await expect(phone.getByLabel('Всем на ТВ')).toBeVisible();
    for (const page of [tv, phone]) assert.ok(await page.evaluate(() => !globalThis.DMBook));
    assert.deepEqual(errors, []);
    process.stdout.write(engine.name() + ': DM, TV and player passed.\n');
  } finally {
    await browser.close();
  }
}

const queue = assets.values();
await Promise.all(Array.from({ length: 4 }, () => checkFiles(queue)));
process.stdout.write(site + ' matches the local build (' + assets.length + ' web files).\n');
for (const engine of [chromium, webkit]) await checkScreens(engine);
