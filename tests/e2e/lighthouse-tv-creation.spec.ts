import type { RollFeedResponse } from '../../packages/contracts/src/dice/rolls.ts';
import { expect, test, type Locator, type Page } from '@playwright/test';

import { makeLighthouseTable, pairLighthouseScreen } from './support/lighthouse.ts';
import { closePages, freshPage } from './support/pages.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({
  baseURL: SIGN_IN_ORIGIN,
  actionTimeout: 15_000,
  trace: 'off',
  screenshot: 'off',
  launchOptions: { args: ['--enable-unsafe-swiftshader'] },
});
test.afterEach(closePages);
const next = (d: Locator) => d.getByRole('button', { name: 'Далее', exact: true }).click();
async function boxes(d: Locator, name: RegExp, n: number) {
  const choices = d.getByRole('group', { name }).getByRole('checkbox');
  for (let i = 0; i < n; i++) await choices.nth(i).check();
}
async function openBuilder(page: Page, link: string, seat: RegExp) {
  await page.goto(link);
  await page.getByRole('button', { name: seat }).click();
  await expect(page.locator('.folio-portrait img')).toBeVisible({ timeout: 30000 });
  await page
    .locator('#sheet-player-book')
    .getByRole('button', { name: 'Создать своего героя' })
    .click();
  const dialog = page.locator('.builder-dialog:modal');
  await dialog.getByRole('radio', { name: /^Плут/ }).click();
  return dialog;
}
async function rollStep(d: Locator) {
  await next(d);
  await d.getByRole('radio', { name: /^Полурослик/ }).click();
  await d.getByRole('radio', { name: /^Преступник/ }).click();
  await boxes(d, /^Языки помимо/, 3);
  await next(d);
  await d.getByRole('radio', { name: 'Броски 4к6' }).click();
}
test('a public ability throw shows four faces, the discarded die and the sum; the draft stays on the phone', async ({
  browser,
}, info) => {
  test.setTimeout(150_000);
  const opts = { baseURL: SIGN_IN_ORIGIN, locale: 'ru-RU', reducedMotion: 'reduce' as const };
  const dm = await freshPage(browser, opts);
  const tv = await freshPage(browser, {
    ...opts,
    reducedMotion: 'no-preference',
    viewport: { width: 1280, height: 720 },
  });
  const phone = await freshPage(browser, { ...opts, viewport: { width: 390, height: 844 } });
  const table = await makeLighthouseTable(dm, SIGN_IN_CAMPAIGNS.lighthouseTvCreation);
  await pairLighthouseScreen(dm, tv);
  await expect(tv.locator('.display-scene')).toBeVisible();
  await expect(tv.locator('.display-dice-stage')).toBeAttached();
  const draft = await openBuilder(phone, table.link, /Ася/);
  await rollStep(draft);
  const share = draft.getByRole('checkbox', { name: 'Показывать эти броски за столом' });
  await expect(share).toBeChecked();
  await share.uncheck();
  const throwOne = async () => {
    const receipt = phone.waitForResponse(
      (r) => r.url().includes('/characters/ability-rolls') && r.request().method() === 'POST',
    );
    await draft.getByRole('button', { name: /^Бросить 4к6/ }).click();
    const result = await receipt;
    expect(result.ok()).toBe(true);
    const faces = ((await result.json()) as { rolls: number[][] }).rolls.at(-1);
    if (!faces) throw new Error('The server did not record the ability roll');
    return faces;
  };
  await throwOne();
  const rollsPath = '/api/campaigns/' + table.campaignId + '/rolls?perspective=PARTY';
  const read = async () =>
    ((await (await tv.request.get(rollsPath)).json()) as RollFeedResponse).rolls.filter(
      (e) => e.subject.kind === 'creation-ability',
    );
  expect(await read()).toHaveLength(0);
  await share.check();
  const faces = await throwOne();
  await expect.poll(async () => (await read()).length).toBe(1);
  const stage = tv.locator('.display-dice-stage');
  await expect(stage).toBeVisible({ timeout: 20000 });
  await expect(stage.locator('.display-die-face')).toHaveText(faces.map(String));
  await expect(stage.locator('.is-dropped .display-die-face')).toHaveText(
    String(Math.min(...faces)),
  );
  await expect(stage.locator('.dice-plate-sum')).toContainText(
    String(faces.reduce((a, b) => a + b, 0) - Math.min(...faces)),
  );
  await expect(stage).toHaveAttribute('data-landed', '');
  await tv.screenshot({ path: info.outputPath('television-ability.png'), animations: 'disabled' });
  await expect(stage).toBeHidden({ timeout: 15000 });
  await expect(tv.locator('.display-scene')).toBeVisible();
  await expect(tv.locator('.builder-dialog,.display-creation')).toHaveCount(0);
});
