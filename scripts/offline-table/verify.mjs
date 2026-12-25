/* global document, innerWidth, window -- Playwright evaluates browser callbacks in the page. */
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, expect, webkit } from '@playwright/test';
import { checkFrames, checkMotion, checkPages, snapshot } from './verify-views.mjs';
import { checkStage, checkPhone, contents, openTV, showPlace } from './verify-stage.mjs';
import { checkMobile } from './verify-mobile.mjs';
import { checkPhoneSheet } from './verify-phone-sheet.mjs';
import { checkDisplay } from './verify-display.mjs';
import { checkBattle } from './verify-battle.mjs';
import { checkQuick } from './verify-quick.mjs';
import { checkReader } from './verify-reader.mjs';
import { checkDice } from './verify-dice.mjs';
import { checkPublicRolls } from './verify-public-rolls.mjs';
import { checkCouncil } from './verify-council.mjs';
import { checkDepth } from './verify-depth.mjs';
import { checkEvening } from './verify-evening.mjs';
import { checkHeroes } from './verify-heroes.mjs';
import { checkPulses } from './verify-pulses.mjs';
import { checkCharms } from './verify-charms.mjs';
import { checkArea } from './verify-area.mjs';
import { checkSpells } from './verify-spells.mjs';
import { checkGrip } from './verify-grip.mjs';
import { checkTactics } from './verify-tactics.mjs';
import { checkReach } from './verify-reach.mjs';
import { checkActions } from './verify-actions.mjs';
import { checkMovement } from './verify-movement.mjs';
import { checkSight } from './verify-sight.mjs';
import { checkAttacks } from './verify-attacks.mjs';
import { checkEffects } from './verify-effects.mjs';
import { checkGear } from './verify-gear.mjs';
import { checkCraft } from './verify-craft.mjs';
import { checkMarket } from './verify-market.mjs';
import { checkLoot } from './verify-loot.mjs';
import { checkRoad } from './verify-road.mjs';
import { checkCamp } from './verify-camp.mjs';
import { checkWeather } from './verify-weather.mjs';
import { checkCalendar } from './verify-calendar.mjs';
import { checkDecisions } from './verify-decisions.mjs';
import { checkClues } from './verify-clues.mjs';
import { checkContacts } from './verify-contacts.mjs';
import { checkWorldMap } from './verify-world-map.mjs';
import { checkQuests } from './verify-quests.mjs';
import { checkGrowth } from './verify-growth.mjs';
import { checkLife } from './verify-life.mjs';
import { checkHealth } from './verify-health.mjs';
import { checkSession } from './verify-session.mjs';
import { checkMechanics } from './verify-mechanics.mjs';
import { repairs } from './verify-repairs.mjs';
import { checkInterface } from './verify-interface.mjs';
import { checkPowers } from './verify-powers.mjs';
import { checkInventory } from './verify-inventory.mjs';
import { checkLan } from './verify-lan.mjs';
import { checkStart } from './verify-start.mjs';
import { checkResume } from './verify-resume.mjs';
import { checkBackup } from './verify-backup.mjs';
import { silent } from './silence.mjs';

// Observe the default short-lived public receipt concurrently with the roll.
// The sheet can render after the TV has already returned to its previous frame.
const publicTotal = (screen) =>
  screen
    .locator('#throw:not([hidden]) [data-roll-result][data-total]')
    .getAttribute('data-total', { timeout: 15000 });
const throwDice = (page) => page.getByRole('button', { name: 'Бросить', exact: true }).click();

const masterFile = process.argv.indexOf('--book-file');
const entry =
  masterFile < 0
    ? new URL('../../editions/lighthouse/index.html', import.meta.url)
    : pathToFileURL(process.argv[masterFile + 1]);
const separate = process.argv.indexOf('--player-file');
const playerEntry =
  separate < 0 ? new URL('player.html', entry) : pathToFileURL(process.argv[separate + 1]);
await access(fileURLToPath(playerEntry));
const browser = silent(await (process.argv.includes('--webkit') ? webkit : chromium).launch());
try {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 980 },
  });
  const attempts = [];
  const errors = [];
  const loads = new Map();
  context.on('request', (r) => {
    if (/^(https?|wss?):/.test(r.url())) attempts.push(r.url());
    if (r.resourceType() === 'script' && r.url().startsWith('file:')) {
      const p = r.frame().page();
      if (!loads.has(p)) loads.set(p, []);
      loads.get(p).push(new URL(r.url()).pathname);
    }
  });
  context.on('page', (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('websocket', (socket) => attempts.push(socket.url()));
  });
  const dm = await context.newPage();
  await dm.goto(entry.href);
  await expect(dm.getByRole('heading', { name: 'Ваш стол на празднике' })).toBeVisible();
  await snapshot(dm, 'master');
  await checkStage(dm);
  await checkReader(dm);
  await checkPages(dm);
  const openedTV = dm.waitForEvent('popup');
  await showPlace(dm);
  const tv = await openedTV;
  assert.ok(tv, 'The DM opens a second window for the TV');
  await expect(tv.locator('#frame')).toContainText('Фонарная Гавань');
  await checkFrames(dm, tv);
  await dm.getByRole('button', { name: 'Следующая сцена' }).click();
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  await expect(tv.locator('#frame')).toContainText('Фонарная Гавань');
  await dm.getByRole('button', { name: 'Поставить закладку' }).click();
  await dm.keyboard.press('ArrowRight');
  await expect(dm.locator('h1')).toHaveText('Пристань и маленький выбор');
  await dm.reload();
  await expect(dm.locator('h1')).toHaveText('Пристань и маленький выбор');
  await contents(dm);
  await expect(dm.locator('[data-shortcut="1"]')).toContainText('К закладке');
  await expect(dm.locator('[data-scene-link]')).toHaveCount(36);
  await dm.locator('[data-scene-link]').last().click();
  await expect(dm.getByRole('button', { name: 'Следующая сцена' })).toBeDisabled();
  await openTV(dm);
  await dm.locator('[data-kind="event"]').click();
  await expect(dm.locator('#cast-preview')).toContainText('Возвращение домой');
  await expect(tv.locator('#frame')).toContainText('Фонарная Гавань');
  await dm.locator('[data-project]').click();
  await expect(tv.locator('.frame-illustration img')).toHaveAttribute('src', 'art/event-dawn.webp');
  await tv.locator('.frame-illustration img').evaluate((img) => img.decode());
  await dm.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await dm.getByRole('button', { name: 'Главы', exact: true }).click();
  await dm.getByRole('button', { name: 'Вернуться к закладке' }).click();
  await expect(dm.locator('h1')).toHaveText('Три одинаковых звона');
  for (const [page, id] of [
    [dm, 'dm'],
    [tv, 'tv'],
  ]) {
    await expect(page.locator('body')).toBeVisible();
    if (id === 'tv') assert.ok(!(await page.content()).includes('За ширмой'));
  }
  const popup = dm.waitForEvent('popup');
  await dm.getByRole('button', { name: 'Лист игрока' }).click();
  const player = await popup;
  await expect(player.locator('h1')).toHaveText('Ася Вереск');
  await snapshot(player, 'player-desktop');
  await player.getByRole('button', { name: 'Мудрость', exact: false }).click();
  await expect(player.locator('[data-roll-result]')).toHaveAttribute('data-total', /-?\d+/);
  await expect(player.locator('.dice-stage')).toHaveAttribute(
    'data-renderer',
    /^(webgl|canvas3d)$/,
  );
  await expect(tv.locator('#throw')).toBeHidden();
  await player.getByRole('button', { name: 'Закрыть результат' }).click();
  await showPlace(dm);
  const activeTV = context
    .pages()
    .find((p) => new URL(p.url()).pathname.endsWith('/tv.html') && !p.isClosed());
  await expect(activeTV.locator('#frame')).toContainText('Фонарная Гавань');
  await checkMotion(dm, activeTV);
  await player.getByRole('button', { name: 'Кубики', exact: true }).click();
  await player.getByLabel('Всем на ТВ').check();
  const [displayed] = await Promise.all([publicTotal(activeTV), throwDice(player)]);
  await expect(player.locator('[data-roll-result]')).toHaveAttribute('data-total', /\d+/);
  await expect(player.locator('[data-roll-route]')).toContainText('Через мастера');
  const result = await player.locator('[data-roll-result]').getAttribute('data-total');
  assert.equal(displayed, result);
  await expect(activeTV.locator('#throw')).toBeHidden({ timeout: 12000 });
  await expect(activeTV.locator('#frame')).toContainText('Фонарная Гавань');
  await player.setViewportSize({ width: 390, height: 844 });
  await player.getByRole('button', { name: 'Закрыть результат' }).click();
  assert.ok(await player.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const standalone = await context.newPage();
  await standalone.goto(playerEntry.href);
  await expect(standalone.locator('h1')).toBeVisible();
  await standalone.getByRole('button', { name: 'Кубики', exact: true }).click();
  await standalone.getByLabel('Всем на ТВ').check();
  const ownWindow = standalone.waitForEvent('popup');
  const [shown] = await Promise.all([ownWindow.then(publicTotal), throwDice(standalone)]);
  const soloTV = await ownWindow;
  await expect(standalone.locator('[data-roll-result]')).toHaveAttribute('data-total', /\d+/);
  await expect(standalone.locator('[data-roll-route]')).toContainText('Отдельное окно');
  const soloResult = await standalone.locator('[data-roll-result]').getAttribute('data-total');
  assert.equal(shown, soloResult);
  await expect(activeTV.locator('#throw')).toBeHidden();
  for (const p of [player, standalone, activeTV, soloTV]) {
    assert.ok(
      await p.evaluate(
        () =>
          !window.DMBook &&
          !window.TableBattle &&
          !window.Lighthouse?.people &&
          !window.TableCouncil &&
          !window.CouncilStories &&
          !window.HeroScenes,
      ),
    );
    assert.ok(
      !loads
        .get(p)
        .some((path) =>
          /(?:council(?:-stories|-view)?|hero-scenes|dm-book|cast\.generated|materials\.generated|scene-cues|book|journal|reader|reader-tools|quick-scene|catalog|storyboard|projector|battle|combat-desk|encounter-health|reading|scene-checks|navigation|stage|atlas)\.js$/.test(
            path,
          ),
        ),
    );
  }
  await snapshot(player, 'player-phone', true);
  await snapshot(activeTV, 'tv');
  await player.getByRole('button', { name: 'Выбрать героя' }).click();
  await player.getByRole('button', { name: /Финн Меднолист/ }).click();
  await expect(player.locator('h1')).toHaveText('Финн Меднолист');
  await player.getByRole('button', { name: 'Уменьшить здоровье' }).click();
  await player.reload();
  await expect(player.locator('#hero-hp')).toHaveText('30 / 31');
  await checkMechanics(dm, player, activeTV);
  await checkPhone(dm);
  await snapshot(dm, 'master-phone');
  assert.deepEqual(attempts, []);
  assert.deepEqual(errors, []);
  await context.close();
  await checkDisplay(browser, entry);
  await checkBattle(browser, entry);
  await checkQuick(browser, entry);
  await checkMobile(browser, entry, playerEntry);
  await checkPhoneSheet(browser, playerEntry);
  await repairs(browser, entry, playerEntry);
  await checkBackup(browser, entry, playerEntry);
  await checkResume(browser, entry, playerEntry);
  await checkStart(browser, entry, playerEntry);
  await checkLan(browser, entry);
  await checkInventory(browser, entry);
  await checkPowers(browser, entry, playerEntry);
  await checkInterface(browser, entry, playerEntry);
  await checkSession(browser, entry, playerEntry);
  await checkPublicRolls(browser, entry, playerEntry);
  await checkDice(browser, entry, playerEntry);
  await checkHealth(browser, entry, playerEntry);
  await checkLife(browser, entry, playerEntry);
  await checkGrowth(browser, entry, playerEntry);
  await checkQuests(browser, entry, playerEntry);
  await checkContacts(browser, entry, playerEntry);
  await checkRoad(browser, entry, playerEntry);
  await checkLoot(browser, entry, playerEntry);
  await checkMarket(browser, entry, playerEntry);
  await checkCraft(browser, entry, playerEntry);
  await checkGear(browser, entry, playerEntry);
  await checkEffects(browser, entry, playerEntry);
  await checkAttacks(browser, entry, playerEntry);
  await checkSight(browser, entry, playerEntry);
  await checkMovement(browser, entry);
  await checkActions(browser, entry);
  await checkReach(browser, entry);
  await checkTactics(browser, entry);
  await checkGrip(browser, entry);
  await checkSpells(browser, entry);
  await checkArea(browser, entry);
  await checkCharms(browser, entry);
  await checkPulses(browser, entry);
  await checkCamp(browser, entry, playerEntry);
  await checkWeather(browser, entry, playerEntry);
  await checkCalendar(browser, entry, playerEntry);
  await checkDecisions(browser, entry, playerEntry);
  await checkClues(browser, entry, playerEntry);
  await checkWorldMap(browser, entry, playerEntry);
  await checkEvening(browser, entry, playerEntry);
  await checkDepth(browser, entry, playerEntry);
  await checkCouncil(browser, entry, playerEntry);
  await checkHeroes(browser, entry, playerEntry);
  console.log('Offline book, player, public display and dice passed.');
} finally {
  await browser.close();
}
