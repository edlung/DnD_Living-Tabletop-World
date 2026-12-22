// Explicit release check only. No credentials, saved browser profiles or live game rooms.
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { chromium, webkit, expect } from '@playwright/test';
import { checkFiles, publishedFiles, release, site } from './vps-files.ts';
import { showPlace } from './verify-stage.mjs';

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

// This checkout ships the portable edition. Reject developer-only flags such as --candidate
// so a check of the published release can never be mistaken for a check of a new build.
parseArgs();
const files = await publishedFiles();
process.stdout.write(`Checking Lighthouse release ${release} at ${site}\n`);
await checkFiles(files);
process.stdout.write(`All ${files.size} published web files match.\n`);
for (const engine of [chromium, webkit]) await checkScreens(engine);
