import { expect, test, type Page } from '@playwright/test';

import type { RollEntry, RollFeedResponse } from '../../packages/contracts/src/dice/rolls.ts';
import { makeLighthouseTable, pairLighthouseScreen } from './support/lighthouse.ts';
import { closePages, freshPage } from './support/pages.ts';
import { openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({
  baseURL: SIGN_IN_ORIGIN,
  trace: 'off',
  screenshot: 'off',
  launchOptions: { args: ['--enable-unsafe-swiftshader'] },
});
test.afterEach(closePages);

async function answerCheck(dm: Page, player: Page, privateCheck = false) {
  await openSheet(dm, 'Кубики');
  const ask = dm.locator('#sheet-dice').getByRole('region', { name: 'Попросить проверку' });
  const asya = ask.locator('.dice-recipient-options label').filter({ hasText: 'Ася Вереск' });
  await expect(asya.locator('.medallion-portrait')).toBeVisible();
  await asya.click();
  await expect(asya.getByRole('radio')).toBeChecked();
  const check = ask.getByRole('combobox', { name: 'Проверка' });
  const options = ask.getByRole('listbox', { name: 'Проверка' });
  const nature = options.getByRole('option').filter({
    has: dm.locator('.skill-engraving[data-skill="nature"]'),
  });
  if (privateCheck) {
    await check.press('ArrowDown');
    await expect(options).toBeVisible();
    await expect(options.getByRole('group').first().locator('.skill-engraving')).toHaveCount(18);
    const checked = new Set<string>();
    for (const icon of [
      options.locator('.skill-engraving[data-skill="investigation"]'),
      nature.locator('.skill-engraving'),
      options.getByRole('group').nth(1).locator('.glyph[style*="--glyph-melee"]'),
      options.getByRole('group').nth(2).locator('.glyph[style*="--glyph-speed"]'),
    ]) {
      await expect(icon).toBeVisible();
      checked.add(
        await icon.evaluate(async (element) => {
          const style = getComputedStyle(element);
          const source = style.maskImage.match(/url\("(.*)"\)/u)?.[1];
          if (!source) throw new Error('Missing check art');
          const image = new Image();
          image.src = source;
          await image.decode();
          return image.src + ' ' + style.maskPosition;
        }),
      );
    }
    expect(checked.size).toBe(4);
    await check.press('End');
    await check.press('Enter');
    await expect(options).toBeHidden();
    await expect(check.locator('.glyph[style*="--glyph-talk"]')).toBeVisible();
    await check.press('ArrowUp');
    await expect(options).toBeVisible();
    await check.press('Escape');
    await expect(options).toBeHidden();
    await expect(check).toBeFocused();
  }
  await check.click();
  await nature.click();
  await expect(check.locator('.skill-engraving[data-skill="nature"]')).toBeVisible();
  await check.focus();
  await expect(check).toHaveCSS('outline-width', '0px');
  if (privateCheck) {
    const difficulty = ask.getByRole('spinbutton', { name: /^Сложность/ });
    const less = ask.getByRole('button', { name: 'Уменьшить сложность' });
    const more = ask.getByRole('button', { name: 'Увеличить сложность' });
    await expect(difficulty).toHaveValue('');
    await expect(less).toBeDisabled();
    await more.click();
    await expect(difficulty).toHaveValue('1');
    await difficulty.fill('13');
    await expect(difficulty).toHaveCSS('outline-width', '0px');
    await expect(difficulty).toHaveCSS('border-bottom-width', '0px');
    await more.click();
    await expect(difficulty).toHaveValue('14');
    await less.click();
    await expect(difficulty).toHaveValue('13');
    for (const button of [less, more]) {
      const offsets = await button.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const mark = element.querySelector('.dice-step-mark')?.getBoundingClientRect();
        if (!mark) throw new Error('Missing step mark');
        return [
          Math.abs(box.x + box.width / 2 - mark.x - mark.width / 2),
          Math.abs(box.y + box.height / 2 - mark.y - mark.height / 2),
        ];
      });
      expect(offsets).toEqual([0, 0]);
    }
    const builder = dm.locator('#sheet-dice').getByRole('region', { name: 'Бросить кубики' });
    await expect(builder.getByRole('heading')).toHaveCSS('background-image', 'none');
    const audience = builder.getByRole('combobox', { name: 'Кто видит' });
    const viewers = builder.getByRole('listbox', { name: 'Кто видит' });
    await audience.click();
    await expect(
      viewers.getByRole('option', { name: 'Все за столом' }).locator('.glyph'),
    ).toBeVisible();
    await expect(viewers.getByRole('option', { name: 'Только я' }).locator('.glyph')).toBeVisible();
    const recipient = viewers.getByRole('option', { name: 'Ася Вереск и я' });
    await expect(recipient.locator('.medallion-portrait')).toBeVisible();
    await recipient.click();
    await expect(audience.locator('.medallion-portrait')).toBeVisible();
    await audience.press('ArrowDown');
    await expect(viewers).toBeVisible();
    await audience.press('Home');
    await audience.press('ArrowDown');
    await audience.press('Enter');
    await expect(audience).toContainText('Только я');
    await audience.click();
    await viewers.getByRole('option', { name: 'Все за столом' }).click();
    await expect(audience).toContainText('Все за столом');
    await builder.getByRole('button', { name: 'Увеличить модификатор' }).click();
    await expect(builder.getByRole('spinbutton', { name: 'Модификатор' })).toHaveValue('1');
    await builder.getByRole('button', { name: 'Уменьшить модификатор' }).click();
    await expect(builder.getByRole('spinbutton', { name: 'Модификатор' })).toHaveValue('0');
    const art = await builder.locator('.die-shape').evaluateAll(async (dice) =>
      Promise.all(
        dice.map(async (die) => {
          const url = getComputedStyle(die).backgroundImage.match(/url\("(.*)"\)/u)?.[1];
          if (!url) return false;
          const image = new Image();
          image.src = url;
          await image.decode();
          return image.naturalWidth > 0;
        }),
      ),
    );
    expect(art).toEqual(Array.from({ length: 7 }, () => true));
  }
  await ask.getByRole('checkbox', { name: /^Наедине/ }).setChecked(privateCheck);
  await ask.getByRole('button', { name: 'Попросить', exact: true }).click();
  const pending = dm.locator('#sheet-dice .dice-request.is-open').filter({ hasText: 'Ася Вереск' });
  await expect(pending.locator('.medallion-portrait')).toBeVisible();
  await expect(
    pending.locator(
      '.dice-request-check[data-ability="int"] .skill-engraving[data-skill="nature"]',
    ),
  ).toBeVisible();
  if (privateCheck) {
    await dm.setViewportSize({ width: 390, height: 844 });
    await expect(pending.getByText('Ася Вереск')).toBeVisible();
    expect(await pending.evaluate((row) => row.scrollWidth <= row.clientWidth)).toBe(true);
    const rows = await dm.locator('#sheet-dice .dice-picker > li').evaluateAll((dice) => {
      const counts = new Map<number, number>();
      for (const die of dice) {
        const top = Math.round(die.getBoundingClientRect().top);
        counts.set(top, (counts.get(top) ?? 0) + 1);
      }
      return [...counts.values()];
    });
    expect(rows).toEqual([4, 3]);
    await dm.setViewportSize({ width: 1440, height: 900 });
  }
  const reply = player.waitForResponse(
    (r) => new URL(r.url()).pathname.endsWith('/rolls') && r.request().method() === 'POST',
  );
  const request = player.locator(
    '#sheet-player-book:visible .dice-request.is-open, .asked-check:visible',
  );
  await request.getByRole('button', { name: 'Бросить', exact: true }).first().click();
  const response = await reply;
  expect(response.status()).toBe(201);
  return ((await response.json()) as { roll: RollEntry }).roll;
}

test('the DM casts a player’s actual roll over a scene and a fight, keeping private rolls off the TV', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const opts = { baseURL: SIGN_IN_ORIGIN, locale: 'ru-RU', viewport: { width: 1440, height: 900 } };
  const dm = await freshPage(browser, opts);
  const player = await freshPage(browser, { ...opts, viewport: { width: 390, height: 844 } });
  const tv = await freshPage(browser, { ...opts, viewport: { width: 1280, height: 720 } });
  const table = await makeLighthouseTable(dm, SIGN_IN_CAMPAIGNS.lighthouseTvDice);
  await pairLighthouseScreen(dm, tv);
  await player.goto(table.link);
  await player.getByRole('button', { name: /Ася/ }).click();
  await expect(player.locator('#sheet-player-book')).toBeVisible({ timeout: 30_000 });

  const stage = tv.locator('.display-dice-stage');
  await expect(tv.locator('.display-scene')).toBeVisible();
  await expect(dm.locator('#sheet-screen').getByLabel('Иллюстрация места')).toBeVisible();
  // A reconnect takes a new baseline, even with the same paired device.
  await tv.reload();
  await expect(stage).toBeAttached({ timeout: 20_000 });
  const rollsPath = '/api/campaigns/' + table.campaignId + '/rolls';
  const sent = new Set<string>();
  tv.on('response', async (response) => {
    if (new URL(response.url()).pathname === rollsPath && response.ok()) {
      const feed = (await response.json().catch(() => null)) as RollFeedResponse | null;
      for (const entry of feed?.rolls ?? []) sent.add(entry.rollId);
    }
  });

  const secret = await answerCheck(dm, player, true);
  expect(secret.private).toBe(true);
  const secretDm = await dm.request.post(rollsPath, {
    headers: { origin: SIGN_IN_ORIGIN },
    params: { perspective: 'DM' },
    data: { kind: 'dice', dice: [{ sides: 20, count: 1 }], modifier: 0, hidden: true },
  });
  expect(secretDm.status()).toBe(201);
  const privateDmId = ((await secretDm.json()) as { roll: RollEntry }).roll.rollId;
  await expect(stage).toBeHidden();

  const sceneRoll = await answerCheck(dm, player);
  const sceneGroup = sceneRoll.groups[0];
  if (!sceneGroup) throw new Error('The requested check has no dice');
  await expect(stage).toHaveAttribute('data-roll', sceneRoll.rollId, { timeout: 20_000 });
  await expect(stage).toHaveAttribute('data-rolling', '', { timeout: 12_000 });
  await expect(stage).toHaveCSS('background-color', 'rgb(215, 195, 163)');
  await expect(stage.locator('.dice-plate-who')).toContainText('Ася');
  await expect(stage.locator('.dice-plate-sum')).toHaveCount(0);
  await expect(stage).toHaveAttribute('data-landed', '', { timeout: 12_000 });
  await expect(stage.locator('.display-die-face')).toHaveText(
    sceneGroup.dice.map((die) => String(die.value)),
  );
  await expect(stage.locator('.dice-plate-sum')).toHaveText(
    new RegExp('(?:^|= )' + String(sceneGroup.total) + '$'),
  );
  await expect(stage).toBeHidden({ timeout: 15_000 });
  await expect(tv.locator('.display-scene')).toBeVisible();
  expect(sent.has(sceneRoll.rollId)).toBe(true);
  expect(sent.has(secret.rollId)).toBe(false);
  expect(sent.has(privateDmId)).toBe(false);
  await tv.reload();
  await expect(stage).toBeAttached({ timeout: 20_000 });
  await expect(stage).toBeHidden();

  await openSheet(dm, 'Схватка');
  await dm
    .locator('#sheet-encounter')
    .getByRole('button', { name: 'Начать: Смотрители причала' })
    .click();
  await expect(tv.locator('.display-board')).toBeVisible({ timeout: 30_000 });
  await tv.emulateMedia({ reducedMotion: 'reduce' });
  const battleRoll = await answerCheck(dm, player);
  await expect(stage).toHaveAttribute('data-roll', battleRoll.rollId, { timeout: 20_000 });
  await expect(stage).toHaveAttribute('data-landed', '');
  await expect(stage).not.toHaveAttribute('data-rolling', '');
  await expect(stage.locator('.display-die-face')).toHaveText(
    battleRoll.groups.flatMap((group) => group.dice.map((die) => String(die.value))),
  );
  await expect(stage).toBeHidden({ timeout: 15_000 });
  await expect(tv.locator('.display-battle .initiative-band')).toBeVisible();

  const dmRoll = await dm.request.post(rollsPath, {
    headers: { origin: SIGN_IN_ORIGIN },
    params: { perspective: 'DM' },
    data: { kind: 'dice', dice: [{ sides: 6, count: 2 }], modifier: 0, hidden: false },
  });
  expect(dmRoll.status()).toBe(201);
  const publicDm = ((await dmRoll.json()) as { roll: RollEntry }).roll;
  await expect(stage).toHaveAttribute('data-roll', publicDm.rollId, { timeout: 20000 });
  await expect(stage.locator('.dice-plate-who')).toContainText('Мастер');
  await expect(stage).toBeHidden({ timeout: 15000 });
  await expect(tv.locator('.display-board')).toBeVisible();
});
