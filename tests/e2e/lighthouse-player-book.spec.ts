import { randomUUID } from 'node:crypto';
import { checkStudioProofs } from './support/hero-studio.ts';
import { expect, test, type Page } from '@playwright/test';

import { checkStepPicker } from './support/builder-controls.ts';
import { chooseBookPage } from './support/lighthouse-reading.ts';
import { makeLighthouseTable, pairLighthouseScreen } from './support/lighthouse.ts';
import { checkChronicleModes } from './support/lighthouse-art.ts';
import { playerControlIssues } from './support/lighthouse-controls.ts';
import { checkMapSpacing } from './support/lighthouse-layout.ts';
import { checkBuilderFooter, checkHarborScene } from './support/lighthouse-scene.ts';
import { closePages, freshPage } from './support/pages.ts';
import { openSheet } from './support/shell.ts';
import { SIGN_IN_CAMPAIGNS, SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });
test.afterEach(closePages);
const book = (p: Page) => p.locator('#sheet-player-book');
const name = 'Янтарь Ветрочёт';

async function createHero(player: Page) {
  await book(player).getByRole('button', { name: 'Создать своего героя' }).click();
  const form = player.locator('dialog.builder-dialog[open]');
  await player.setViewportSize({ width: 390, height: 844 });
  const next = form.getByRole('button', { name: 'Далее', exact: true });
  const picker = form.getByRole('combobox', { name: 'Перейти к шагу' });
  const advance = async () => {
    await expect.poll(() => player.evaluate(playerControlIssues)).toEqual([]);
    await next.click();
    await checkStepPicker(picker);
  };
  const firstChoices = async (group: RegExp, count: number) => {
    const choices = form.getByRole('group', { name: group }).getByRole('checkbox');
    for (let n = 0; n < count; n++) await choices.nth(n).check();
  };
  await form.getByRole('radio', { name: /^Плут/ }).click();
  await player.setViewportSize({ width: 320, height: 568 });
  await player.evaluate(() => {
    document.documentElement.style.fontSize = '125%';
  });
  for (const index of ['2', '6', '0']) {
    await picker.selectOption(index);
    await checkStepPicker(picker);
  }
  await expect(form.getByRole('radio', { name: /^Плут/ })).toBeChecked();
  await checkBuilderFooter(form);
  await player.evaluate(() => {
    document.documentElement.style.fontSize = '';
  });
  await player.setViewportSize({ width: 390, height: 844 });
  await advance();
  await form.getByRole('radio', { name: /^Полурослик/ }).click();
  await form.getByRole('radio', { name: /^Преступник/ }).click();
  await firstChoices(/^Языки помимо/, 3);
  await advance();
  await advance();
  await expect(
    form
      .getByRole('group', { name: /^Навыки класса/ })
      .locator('.skill-engraving')
      .first(),
  ).toBeVisible();
  await firstChoices(/^Навыки класса/, 4);
  await firstChoices(/^Мастерство(?! оружия)/, 2);
  await firstChoices(/^Мастерство оружия/, 2);
  for (let n = 0; n < 3; n++) await advance();
  await expect(form.locator('.builder-nav-open')).toHaveCount(0);
  await checkBuilderFooter(form);
  await expect(form.locator('.builder-make-short')).toHaveText('Создать');
  await form.getByLabel('Имя', { exact: true }).fill(name);
  await expect(form.getByRole('button', { name: 'Нарисовать портрет' })).toBeDisabled();
  await checkStudioProofs(player, form);
  await form.getByLabel('Описание героя', { exact: true }).fill('Серебряная пряжка в виде фонаря.');
  await form.getByLabel('Предыстория для вас и мастера').fill('Я дал обещание старому смотрителю.');
  await form.getByRole('button', { name: 'Создать персонажа', exact: true }).click();
  await expect(form).toBeHidden();
  await player.setViewportSize({ width: 1440, height: 900 });
  await expect(book(player).getByRole('heading', { name })).toBeVisible({ timeout: 30_000 });
}

async function playFight(dm: Page, player: Page, tv: Page, campaignId: string) {
  await openSheet(dm, 'Схватка');
  const controls = dm.locator('#sheet-encounter');
  await expect(controls.getByRole('button', { name: 'Начать: Смотрители причала' })).toBeEnabled();
  await expect(controls.getByRole('checkbox', { name: new RegExp(name) })).toBeChecked();
  await controls.getByRole('checkbox', { name: /Ася Вереск/ }).uncheck();
  const start = controls.getByRole('button', { name: 'Начать схватку', exact: true });
  await expect(start).toBeEnabled();
  const [started] = await Promise.all([
    dm.waitForResponse(
      (res) =>
        res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/commands'),
    ),
    start.click(),
  ]);
  expect(await started.json()).toMatchObject({ status: 'accepted' });
  await expect(dm.getByRole('region', { name: 'Поле боя', exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(controls).toBeHidden();
  const field = player.getByRole('region', { name: 'Поле боя', exact: true });
  await expect(field).toBeVisible({ timeout: 30_000 });
  await expect(book(player)).toBeHidden();
  const immersive = player.getByRole('button', { name: 'Во весь экран', exact: true });
  await immersive.click();
  const leaveField = player.getByRole('button', { name: 'Свернуть поле', exact: true });
  await expect(leaveField).toHaveAttribute('aria-pressed', 'true');
  await expect(player.locator('.player-dock')).toBeHidden();
  await leaveField.click();
  await expect(immersive).toHaveAttribute('aria-pressed', 'false');
  await expect(player.locator('.player-dock')).toBeHidden();
  await expect(player.getByRole('button', { name: 'В книгу', exact: true })).toBeVisible();
  await player.locator('.field-dice').click();
  await expect(player.locator('#sheet-dice .dice-builder')).toBeVisible();
  await player.locator('#sheet-dice .sheet-close').click();
  await expect(field).toBeVisible();
  await expect(tv.locator('.display-board')).toHaveAttribute('inert', '', { timeout: 30_000 });
  await expect(tv.locator('.display-battle .initiative-band')).toBeVisible();
  await expect(tv.locator('.display-board .board--flat')).toBeVisible();
  await expect(tv.locator('.turn-tray')).toHaveCount(0);
  const figure = tv.locator('.display-board .miniature[data-plinth]').first();
  await expect(figure).toBeVisible({ timeout: 30_000 });
  expect(
    await figure.evaluate((el) => {
      const square = el.closest('.board-square');
      return (
        square !== null &&
        el.getBoundingClientRect().height <= square.getBoundingClientRect().height + 1
      );
    }),
  ).toBe(true);
  const panels = player.getByRole('button', { name: 'Панели боя' });
  await expect(panels).toHaveAttribute('aria-expanded', 'false');
  const viewport = field.locator('.board-viewport');
  for (const width of [390, 320]) {
    await player.setViewportSize({ width, height: 844 });
    await expect
      .poll(() =>
        viewport.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return box.top < 180 && box.width >= innerWidth * 0.9 && box.height >= innerHeight * 0.45;
        }),
      )
      .toBe(true);
    await checkMapSpacing(player, field);
  }
  await panels.click();
  const expand = player.getByRole('button', { name: 'Развернуть карту' });
  await expect(expand).toHaveAttribute('aria-expanded', 'true');
  await expand.click();
  await field.getByRole('button', { name: 'Показать всё поле' }).click();
  await expect
    .poll(async () => {
      const plane = await field.locator('.board-plane').boundingBox();
      const frame = await viewport.boundingBox();
      return !!plane && !!frame && plane.width <= frame.width && plane.height <= frame.height;
    })
    .toBe(true);
  await player.setViewportSize({ width: 1440, height: 900 });
  const path = '/api/campaigns/' + campaignId;
  const read = async () => {
    const response = await dm.request.get(path + '/encounter', { params: { perspective: 'DM' } });
    expect(response.ok()).toBe(true);
    return (
      (await response.json()) as {
        encounter: {
          currentCombatantId: string;
          combatants: {
            entity: { entityId: string; name: string };
            position: { x: number; y: number };
          }[];
        };
      }
    ).encounter;
  };
  let fight = await read();
  const hero = fight.combatants.find((c) => c.entity.name === name);
  if (!hero) throw new Error('New party member did not join the harbour fight');
  for (
    let n = 0;
    n < fight.combatants.length && fight.currentCombatantId !== hero.entity.entityId;
    n++
  ) {
    const ended = await dm.request.post(path + '/commands', {
      headers: { origin: SIGN_IN_ORIGIN },
      data: {
        commandId: randomUUID(),
        command: { type: 'EndTurn', combatantId: fight.currentCombatantId },
      },
    });
    expect(await ended.json()).toMatchObject({ status: 'accepted' });
    fight = await read();
  }
  const tray = player.locator('.turn-tray');
  await expect(tray).toBeVisible({ timeout: 30_000 });
  const x = hero.position.x + 1,
    y = hero.position.y;
  await field.locator(`button[data-x="${String(x)}"][data-y="${String(y)}"]`).focus();
  await player.keyboard.press('Enter');
  await expect(field.locator('.board-square.is-selected .square-aim')).toBeVisible();
  await field.getByRole('button', { name: 'Идти сюда', exact: true }).click();
  await expect
    .poll(
      async () =>
        (await read()).combatants.find((c) => c.entity.entityId === hero.entity.entityId)?.position,
    )
    .toEqual({ x, y });
  await tray.getByRole('button', { name: 'Закончить ход', exact: true }).click();
  await expect(tray).toBeHidden();
  await openSheet(dm, 'Схватка');
  await controls.getByRole('button', { name: 'Завершить схватку', exact: true }).click();
  await controls.getByRole('button', { name: 'Да, завершить схватку', exact: true }).click();
  await expect(field).toBeHidden({ timeout: 30_000 });
}

test('a Lighthouse player takes a seat, creates a hero, rolls, fights and reads their chapter', async ({
  browser,
}, info) => {
  test.setTimeout(240_000);
  const options = {
    baseURL: SIGN_IN_ORIGIN,
    locale: 'ru-RU',
    viewport: { width: 1440, height: 900 },
  };
  const dm = await freshPage(browser, options);
  const player = await freshPage(browser, options);
  const companion = await freshPage(browser, options);
  const tv = await freshPage(browser, { ...options, viewport: { width: 1920, height: 1080 } });
  dm.setDefaultTimeout(15_000);
  player.setDefaultTimeout(15_000);
  const table = await makeLighthouseTable(dm, SIGN_IN_CAMPAIGNS.lighthousePlayerBook);
  await openSheet(dm, 'Сессия');
  const session = dm.locator('#sheet-session');
  await session.getByLabel('Название', { exact: true }).fill('Первый огонь');
  await session.getByRole('button', { name: 'Начать сессию', exact: true }).click();
  await pairLighthouseScreen(dm, tv);

  await player.goto(table.link);
  const seats = player.locator('[data-seat-edition="lighthouse"]');
  await expect(seats.locator('.table-seat')).toHaveCount(3);
  await expect.poll(() => player.evaluate(playerControlIssues)).toEqual([]);
  for (const hero of ['Финн', 'Тэс', 'Ася'])
    await expect(seats.getByRole('button', { name: new RegExp(hero) })).toBeVisible();
  await seats.getByRole('button', { name: /Ася/ }).click();
  await expect(book(player)).toBeVisible({ timeout: 30_000 });
  await expect(book(player)).toContainText('Ася');
  await expect(book(player).locator('.folio-portrait img')).toBeVisible();
  await chooseBookPage(book(player), 'Герой');
  await book(player).getByRole('button', { name: 'Обзор', exact: true }).click();
  await player.getByRole('tab', { name: 'Навыки' }).click();
  const marks = player.locator('.skill-row .skill-engraving');
  await expect(
    player.locator('.hero-skills .proficiency-mark, .hero-skills > .field-hint'),
  ).toHaveCount(0);
  await expect(player.locator('.skill-row.is-proficient .skill-training').first()).toHaveText(
    'владение',
  );
  await expect(marks).toHaveCount(18);
  const positions = await marks.evaluateAll((icons) =>
    icons.map((icon) => {
      const ink = getComputedStyle(icon);
      return ink.maskImage + ink.maskPosition;
    }),
  );
  expect(new Set(positions).size).toBe(18);
  await player.keyboard.press('Escape');
  await player.locator('#dock-dice').click();
  const quick = player.locator('#sheet-dice .dice-builder');
  await quick.getByRole('combobox', { name: 'Кто видит' }).click();
  await quick.getByRole('option', { name: 'Только мастер и я' }).click();
  const [secret] = await Promise.all([
    player.waitForResponse(
      (res) => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/rolls'),
    ),
    quick.getByRole('button', { name: 'Бросить d20' }).click(),
  ]);
  expect(secret.status()).toBe(201);
  expect(await secret.json()).toMatchObject({
    roll: { private: true, roller: { name: 'Ася Вереск' } },
  });
  const tray = player.getByRole('dialog', { name: 'Стол бросков' });
  await expect(tray).toBeVisible();
  await expect(tray).toHaveCSS('background-color', 'rgb(215, 195, 163)');
  await expect(tv.locator('.display-dice-stage')).toBeHidden();
  await player.keyboard.press('Escape');
  await expect(tray).toBeHidden();
  await expect(quick.getByRole('button', { name: 'Бросить d20' })).toBeFocused();
  await expect(player.locator('#dock-book')).toHaveCount(0);
  await player.locator('#sheet-dice .sheet-close').click();
  await companion.goto(table.link);
  const remaining = companion.locator('[data-seat-edition="lighthouse"]');
  await expect(remaining.locator('.table-seat')).toHaveCount(2);
  await expect(remaining.getByRole('button', { name: /Ася/ })).toHaveCount(0);
  await remaining.getByRole('button', { name: /Финн/ }).click();
  await expect(book(companion).getByRole('heading', { name: /Финн/ })).toBeVisible();
  await checkHarborScene(player);
  await chooseBookPage(book(player), 'Герой');
  await book(player).getByRole('button', { name: 'Обзор', exact: true }).click();
  const abilities = player.locator('.hero-ability-page');
  await expect(abilities.getByRole('radio')).toHaveCount(6);
  await abilities.getByRole('radio', { name: /Интеллект/ }).check();
  await expect(
    abilities.getByRole('button', { name: /Бросить проверку: Интеллект/ }),
  ).toBeVisible();
  await expect(
    abilities.getByRole('button', { name: /Бросить спасбросок: Интеллект/ }),
  ).toBeVisible();
  await player.keyboard.press('Escape');
  for (const width of [1440, 768, 390, 320]) {
    await player.setViewportSize({ width, height: 900 });
    expect(await player.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(
      book(player).getByRole('button', { name: 'Создать своего героя' }),
    ).toBeInViewport();
  }
  await player.setViewportSize(options.viewport);
  await chooseBookPage(book(player), 'Герой');
  await book(player).getByRole('button', { name: 'Обзор', exact: true }).click();
  await player.getByRole('tab', { name: /Рюкзак|Снаряжение/ }).click();
  await expect(player.locator('dialog[open] .inventory')).toBeVisible();
  await expect.poll(() => player.evaluate(playerControlIssues)).toEqual([]);
  await player.keyboard.press('Escape');
  await chooseBookPage(book(player), 'Герой');
  await book(player).getByRole('button', { name: 'Обзор', exact: true }).click();
  await player.getByRole('tab', { name: /Магия|Заклинания/ }).click();
  await expect(player.getByRole('tab', { name: 'Заклинания' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await player.keyboard.press('Escape');
  for (const [label, id] of [
    ['Карта мира', 'places'],
    ['Открытия и материалы', 'journal'],
  ] as const) {
    await chooseBookPage(book(player), id === 'places' ? 'Место' : 'Дневник');
    await book(player).getByRole('button', { name: label }).click();
    const sheet = player.locator('#sheet-' + id);
    await expect(sheet).toBeVisible();
    await expect.poll(() => player.evaluate(playerControlIssues)).toEqual([]);
    await sheet.locator('.sheet-close:visible').click();
    await expect(book(player)).toBeVisible();
  }
  await player.locator('#dock-dice').click();
  await expect(player.locator('#sheet-dice .dice-builder')).toBeVisible();
  await expect(
    player.locator('#sheet-dice').getByRole('combobox', { name: 'Кто видит' }),
  ).toContainText('Только мастер и я');
  await player.locator('#sheet-dice .sheet-close').click();
  await expect(player.locator('#dock-chat,#sheet-chat')).toHaveCount(0);
  await chooseBookPage(book(player), 'Герой');
  await createHero(player);
  await player.reload();
  await expect(book(player).getByRole('heading', { name })).toBeVisible({ timeout: 30_000 });

  await openSheet(dm, 'Отряд');
  const ask = dm.locator('#sheet-party').getByRole('region', { name: /проверку/i });
  await ask.getByLabel('Персонаж', { exact: true }).selectOption({ label: name });
  await ask.getByRole('button', { name: 'Попросить', exact: true }).click();
  const asked = book(player).locator('.dice-asked .dice-request');
  await expect(asked).toBeVisible({ timeout: 30000 });
  await expect(book(companion).locator('.dice-request')).toHaveCount(0);
  await asked.getByRole('button', { name: 'Бросить', exact: true }).click();
  await expect(asked).toHaveCount(0);
  await playFight(dm, player, tv, table.campaignId);
  await openSheet(dm, 'Сессия');
  await session.getByRole('button', { name: 'Завершить сессию', exact: true }).click();
  const kept = 'Мы провели первый бой у фонарей гавани.';
  await session.getByLabel(/^Главное за вечер/).fill(kept);
  await expect(
    session.getByRole('checkbox', { name: 'Написать главу об этой сессии' }),
  ).toBeChecked();
  await session.getByRole('button', { name: 'Да, завершить сессию', exact: true }).click();
  await expect(session.locator('.session-ended')).toContainText('Игроки прочтут её в хронике', {
    timeout: 30_000,
  });
  if (!(await book(player).isVisible())) await player.locator('#dock-player-book').click();
  await chooseBookPage(book(player), 'Дневник');
  await book(player).getByRole('button', { name: 'Хроника', exact: true }).click();
  await expect(
    player.locator('.chronicle-dialog[open]').getByRole('heading', { name: 'Первый огонь' }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(player.locator('.chronicle-dialog[open]')).toContainText(kept);
  await player.setViewportSize({ width: 390, height: 844 });
  await player.evaluate(() => document.fonts.ready);
  await player.screenshot({ path: info.outputPath('first-chronicle.png'), animations: 'disabled' });
  await checkChronicleModes(player);
  await expect(tv.locator('.display-scene')).toBeVisible({ timeout: 30_000 });
  await expect(tv.locator('.display-chronicle')).toHaveCount(0);
  await expect(tv.locator('main.display')).not.toContainText(kept);
});
