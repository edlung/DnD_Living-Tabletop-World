import { expect as baseExpect, test, type Page } from '@playwright/test';
import type { CastResponse } from '../../packages/contracts/src/display/display.ts';
import type { RollEntry } from '../../packages/contracts/src/dice/rolls.ts';
import { makeLighthouseTable, pairLighthouseScreen } from './support/lighthouse.ts';
import { closePages, freshPage } from './support/pages.ts';
import { heardDice, watchDiceSound } from './support/dice-audio.ts';
import { openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({
  baseURL: SIGN_IN_ORIGIN,
  trace: 'off',
  screenshot: 'off',
  launchOptions: { args: ['--enable-unsafe-swiftshader'] },
});
test.afterEach(closePages);
const expect = baseExpect.configure({ timeout: 18_000 });
async function sit(page: Page, link: string, name: RegExp) {
  await page.goto(link);
  await page.getByRole('button', { name }).click();
  await expect(page.locator('#sheet-player-book .folio-portrait img')).toBeVisible();
}
async function throwDie(player: Page, privateRoll = false) {
  const panel = player.locator('#sheet-dice');
  const localTray = player.locator('dialog.throw-table:modal');
  if (await localTray.isVisible())
    await localTray.getByRole('button', { name: 'Закрыть стол бросков' }).click();
  if (!(await panel.isVisible())) await player.locator('.player-dock #dock-dice').click();
  await panel.getByRole('combobox', { name: 'Кто видит' }).click();
  await panel
    .getByRole('option', { name: privateRoll ? 'Только мастер и я' : 'Все за столом' })
    .click();
  const [res] = await Promise.all([
    player.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/rolls'),
    ),
    panel.getByRole('button', { name: 'Бросить d20' }).click(),
  ]);
  expect(res.status()).toBe(201);
  return ((await res.json()) as { roll: RollEntry }).roll;
}

test('a shared illustration returns after two players throw and after a fight', async ({
  browser,
}, info) => {
  test.setTimeout(150_000);
  const phone = { baseURL: SIGN_IN_ORIGIN, locale: 'ru-RU', viewport: { width: 390, height: 844 } };
  const desktop = { ...phone, viewport: { width: 1440, height: 900 } };
  const dm = await freshPage(browser, desktop);
  const asya = await freshPage(browser, phone);
  const finn = await freshPage(browser, phone);
  const tv = await freshPage(browser, desktop);
  await watchDiceSound(tv);
  const table = await makeLighthouseTable(dm, SIGN_IN_CAMPAIGNS.lighthouseTvSpotlight);
  const base = '/api/campaigns/' + table.campaignId;
  await pairLighthouseScreen(dm, tv);
  await Promise.all([sit(asya, table.link, /Ася/), sit(finn, table.link, /Финн/)]);
  const scene = tv.locator('.display-scene');
  await expect(scene).toBeVisible();
  const places = dm.locator('#sheet-screen .screen-cast select');
  const other = places.locator('option:not([value=""])').last();
  const pinned = await other.getAttribute('value');
  if (!pinned) throw new Error('A party-known location is required');
  const name = await other.innerText();
  await places.selectOption(pinned);
  await expect(scene.getByRole('heading', { name, exact: true })).toBeVisible();
  await tv.getByRole('button', { name: 'Включить звук', exact: true }).click();

  // Two receipts may arrive during the same live read. Both must play once, in order.
  const stage = tv.locator('.display-dice-stage');
  const first = await throwDie(asya);
  await expect(stage).toHaveAttribute('data-roll', first.rollId);
  const next = await throwDie(finn);
  await expect(stage).toHaveAttribute('data-roll', next.rollId);
  await expect(stage).toHaveAttribute('data-rolling', '');
  await tv.screenshot({ path: info.outputPath('table-dice-moving.png') });
  await expect(stage).toHaveAttribute('data-landed', '');
  expect(await heardDice(tv)).toContain('1d20');
  await expect(stage.locator('.display-die-face')).toHaveText(
    String(next.groups[0]?.dice[0]?.value),
  );
  await tv.screenshot({ path: info.outputPath('table-dice.png') });
  await expect(stage).toBeHidden();
  await expect(scene.getByRole('heading', { name, exact: true })).toBeVisible();

  const secret = await throwDie(asya, true);
  const publicFeed = await tv.request.get(base + '/rolls', { params: { perspective: 'PARTY' } });
  expect(publicFeed.ok()).toBe(true);
  expect(await publicFeed.text()).not.toContain(secret.rollId);
  await openSheet(dm, 'Схватка');
  const fight = dm.locator('#sheet-encounter');
  await fight.getByRole('button', { name: 'Начать: Смотрители причала' }).click();
  await expect(tv.locator('.display-board')).toBeVisible();
  await expect(tv.locator('.display-board .board--flat .token').first()).toBeVisible();
  const field = tv.locator('.display-board .board-viewport');
  await expect
    .poll(() =>
      field.evaluate((view) => {
        const area = view.getBoundingClientRect();
        return [...view.querySelectorAll('.token')].every((token) => {
          const rect = token.getBoundingClientRect();
          return (
            rect.left >= area.left - 1 &&
            rect.right <= area.right + 1 &&
            rect.top >= area.top - 1 &&
            rect.bottom <= area.bottom + 1
          );
        });
      }),
    )
    .toBe(true);
  await tv.screenshot({ path: info.outputPath('table-battle.png') });
  await openSheet(dm, 'Схватка');
  await fight.getByRole('button', { name: 'Завершить схватку', exact: true }).click();
  await fight.getByRole('button', { name: 'Да, завершить схватку', exact: true }).click();
  await expect(scene.getByRole('heading', { name, exact: true })).toBeVisible();
  await expect(tv.locator('.display-place-card')).toBeHidden();
  await tv.screenshot({ path: info.outputPath('table-location.png') });

  await openSheet(dm, 'Экран стола');
  await places.selectOption('');
  const cast = await tv.request.get(base + '/display/cast');
  expect(((await cast.json()) as CastResponse).cast).toEqual({ kind: 'scene', locationId: null });
  await expect(scene.getByRole('heading', { name: 'Фонарная Гавань' })).toBeVisible();
});
