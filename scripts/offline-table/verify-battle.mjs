/* global window, document, history, innerWidth, innerHeight -- offline pages */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

const click = (page, selector) => page.locator(selector).click();
const start = async (dm) => {
  await click(dm, '[data-action=cast]');
  await click(dm, '[data-kind=battle]');
};
async function layout(dm) {
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [390, 844],
    [768, 1024],
    [1024, 640],
    [1280, 720],
  ]) {
    await dm.setViewportSize({ width, height });
    const failures = await dm.evaluate(() => {
      const find = (s) => document.querySelector(s);
      const body = find('.panel-body');
      body.scrollTop = 0;
      const bad = [];
      if (body.scrollWidth > body.clientWidth + 1) bad.push('overflow');
      const selectors = ['.cast-actions button', '[data-now]', '[data-private-now]'];
      if (innerWidth >= 390) selectors.push('.queue-actions button');
      if (innerWidth >= 1024) selectors.push('[data-vitals]', '[data-piece]', '#cast-preview');
      for (const node of document.querySelectorAll(selectors.join(','))) {
        if (!node.offsetWidth) continue;
        const r = node.getBoundingClientRect();
        const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (
          !node.contains(target) ||
          r.bottom > innerHeight + 1 ||
          r.top < 0 ||
          r.left < 0 ||
          r.right > innerWidth + 1
        )
          bad.push(node.className || node.innerText);
      }
      return bad;
    });
    assert.deepEqual(failures, [], 'Combat desk ' + width + ' × ' + height);
  }
}
async function turns(dm) {
  const b = (s) => click(dm, s);
  await start(dm);
  await b('[data-private-battle]');
  await layout(dm);
  await expect(dm.locator('[data-previous-turn]')).toBeDisabled();
  await b('[data-edit-timer]');
  await dm.locator('[name=effect]').fill('Скрытый свет');
  const scroll = () => dm.locator('.panel-body').evaluate((n) => n.scrollTop);
  const top = await scroll();
  await b('[data-turn]');
  assert.ok(top > 0 && Math.abs((await scroll()) - top) < 2, 'Reading position inside the editor');
  await expect(dm.locator('[name=effect]')).toHaveValue('Скрытый свет');
  await expect(dm.locator('[name=participant]')).toHaveValue('finn');
  await b('[data-edit-queue]');
  await b('[data-down="0"]');
  await expect(dm.locator('.queue-row.current')).toContainText('№2 · Тэс');
  await expect(dm.locator('.combat-row[aria-current] b')).toHaveText('2');
  assert.ok(await dm.evaluate(() => document.activeElement.matches('[data-down="1"]')));
  await b('[data-previous-turn]');
  await expect(dm.locator('[data-private-now]')).toContainText('Финн');
  await expect(dm.locator('[data-combatant="2"] small')).toContainText('Далее');
  await expect(dm.locator('[data-previous-turn]')).toBeDisabled();
  await dm.locator('[data-state="0"]').fill('Секрет мастера');
  await dm.locator('[data-state="0"]').press('Enter');
  await expect(dm.locator('[data-combatant="0"]')).toContainText('Секрет мастера');
  await b('[data-to-field]');
  assert.equal(await scroll(), 0);
  await dm.reload();
  await start(dm);
  await dm.locator('#cast-select select').selectOption('workshop-repairer');
  await b('[data-private-battle]');
  await expect(dm.locator('[name=effect]')).toHaveValue('');
  await dm.locator('#cast-select select').selectOption('dock-keepers');
  await b('[data-private-battle]');
  await b('[data-edit-timer]');
  await expect(dm.locator('[name=effect]')).toHaveValue('Скрытый свет');
  await b('[data-add-effect] button');
  await expect(dm.locator('[name=effect]')).toHaveValue('');
  await expect(dm.locator('[data-combatant="0"]')).toContainText('Скрытый свет');
  for (let i = 0; i < 4; i++) await b('[data-turn]');
  await expect(dm.locator('[data-combat-summary]')).toContainText('Истекло');
  await b('[data-previous-turn]');
  await expect(dm.locator('[data-combatant="0"]')).toContainText('Скрытый свет');
  assert.equal(dm.context().pages().length, 1);
}

async function healthAndRestart(dm, tv) {
  const b = (s) => click(dm, s);
  const hp = dm.locator('[data-vitals="3"]');
  const content = () => tv.locator('#frame').innerHTML();
  const prior = await content();
  const damage = async (n) => {
    await hp.click();
    await dm.locator('.adjust-hp [name=amount]').fill(String(n));
    await b('.adjust-hp button');
    await expect(dm.locator('.encounter-adjust')).toHaveCount(0);
  };
  await damage(12);
  await expect(hp).toHaveText('0 / 10');
  await b('[data-revert-hp="3"]');
  await expect(hp).toHaveText('10 / 10');
  await dm.evaluate(() => {
    window.battleWrite = history.replaceState;
    history.replaceState = () => {
      throw new Error('storage unavailable');
    };
  });
  await damage(3);
  await expect(dm.locator('[data-combat-warning]')).toBeVisible();
  await dm.evaluate(() => {
    history.replaceState = window.battleWrite;
  });
  await b('[data-combat-warning] button');
  await expect(dm.locator('[data-combat-warning]')).toBeHidden();
  await expect(hp).toHaveText('7 / 10');
  assert.equal(await content(), prior);
  const snapshot = () => dm.evaluate(() => [history.state, Object.entries(sessionStorage).sort()]);
  const before = await snapshot();
  await dm.evaluate(() => {
    let writes = 0;
    history.replaceState = function (...args) {
      if (++writes === 2) throw new Error('mid reset');
      return window.battleWrite.apply(history, args);
    };
  });
  const restart = async () => {
    dm.once('dialog', (prompt) => prompt.accept());
    await b('[data-restart]');
  };
  await restart();
  await expect(dm.locator('#panel .panel-feedback')).toContainText('Прежний бой оставлен');
  assert.deepEqual(await snapshot(), before);
  assert.equal(await content(), prior);
  await dm.evaluate(() => {
    history.replaceState = window.battleWrite;
  });
  await restart();
  await expect(hp).toHaveText('10 / 10');
  await expect(dm.locator('[data-roster]')).not.toContainText('Секрет мастера');
  await expect(dm.locator('[data-previous-turn]')).toBeDisabled();
  await expect(tv.locator('.battle-token.active b')).toHaveText('1');
}

async function movement(dm, tv) {
  const b = (s) => click(dm, s);
  const square = (i) => dm.locator('.move-square').nth(i);
  const change = tv.locator('.battle-transfer');
  const board = tv.locator('#frame');
  const before = await board.innerHTML();
  await dm.locator('#cast-preview .battle-token').nth(3).press('Enter');
  await expect(dm.locator('[name=piece]')).toHaveValue('3');
  await expect(dm.locator('[data-moving-other]')).toContainText('Финн');
  await expect(dm.locator('.move-board .battle-axis span:visible')).toHaveCount(18);
  await expect(dm.locator('.move-board .moving b')).toHaveText('4');
  await square(31).click();
  await expect(dm.locator('[data-confirm-move]')).toBeDisabled();
  await square(79).click();
  await expect(dm.locator('[data-destination]')).toContainText('И3 → К8');
  assert.equal(await board.innerHTML(), before);
  await dm.keyboard.press('Escape');
  await expect(dm.locator('.battle-editor')).toHaveCount(0);
  await b('[data-piece="3"]');
  await square(79).click();
  await b('[data-confirm-move]');
  await expect(change).toContainText('И3 → К8');
  await expect(tv.locator('.battle-token.active b')).toHaveText('1');
  await expect(tv.locator('.battle-key li').nth(3)).toContainText('И3 → К8');
  for (const [width, height] of [
    [390, 844],
    [1024, 768],
    [1280, 720],
    [1720, 720],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await tv.setViewportSize({ width, height });
    const visible = await tv.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const field = box('.battle-field'),
        from = box('.move-origin'),
        to = box('.move-landing');
      const legend = box('.battle-transfer'),
        active = box('.battle-key [aria-current]');
      return (
        Math.abs(from.left - field.left - field.width * 0.8) < 1 &&
        Math.abs(from.top - field.top - field.height * 0.25) < 1 &&
        Math.abs(to.right - field.right) < 1 &&
        Math.abs(to.bottom - field.bottom) < 1 &&
        legend.width > 0 &&
        legend.left >= 0 &&
        legend.right <= innerWidth &&
        legend.bottom < box('#fullscreen').top &&
        (legend.top >= active.bottom ||
          legend.left >= active.right ||
          legend.right <= active.left) &&
        (legend.left >= field.right || legend.top >= field.bottom)
      );
    });
    assert.ok(visible, 'Off-turn move markers at ' + width + ' × ' + height);
  }
  await tv.setViewportSize({ width: 1280, height: 720 });
  await b('[data-rewind]');
  await expect(change).toContainText('К8 → И3');
  await b('[data-move]');
  await square(21).press('ArrowRight');
  await b('[data-confirm-move]');
  await expect(change).toContainText('Б3 → В3');
  await b('[data-turn]');
  await expect(change).toHaveCount(0);
  await expect(tv.locator('.move-origin,.move-landing')).toHaveCount(0);
  await expect(tv.locator('.battle-key [aria-current] b')).toHaveText('2');
  await b('[data-rewind]');
  await expect(change).toContainText('В3 → Б3');
  await b('[data-idle]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await b('[data-private-battle]');
  await b('[data-move]');
  await square(0).click();
  await b('[data-confirm-move]');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await b('[data-project]');
  await expect(tv.locator('.battle-key [aria-current] strong')).toHaveText('А1');
  await expect(change).toHaveCount(0);
}

async function rolls(dm, tv) {
  const b = (s) => click(dm, s);
  const submit = () => b('.combat-dice [type=submit]');
  await b('[data-hit]');
  await expect(dm.locator('.combat-dice [name=die]:checked')).toHaveValue('d4');
  await expect(dm.locator('.combat-dice [name=modifier]')).toHaveValue('1');
  await expect(dm.locator('.combat-dice [name=audience]:checked')).toHaveValue('self');
  await submit();
  await expect(dm.locator('[data-roll-result]')).toHaveAttribute('data-total', /^[2-5]$/);
  await expect(tv.locator('#throw')).toBeHidden();
  await b('.end-throw');
  await expect(dm.locator('[data-hit]')).toBeVisible();
  await b('[data-fight-dice]');
  await dm.locator('.combat-dice [name=audience][value=table]').check();
  await dm.locator('.combat-dice [name=duration]').selectOption('15000');
  await submit();
  await expect(tv.locator('[data-roll-result]')).toHaveAttribute('data-total', /^\d+$/);
  await b('[data-stop-tv]');
  await b('.end-throw');
  await expect(tv.locator('.frame-idle')).toBeVisible();
  await expect(dm.locator('[data-turn]')).toBeHidden();
  await expect(dm.locator('[data-project]')).toBeVisible();
  await expect(dm.locator('body > #throw')).toBeHidden();
}
export async function checkBattle(browser, entry) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 720 },
  });
  ctx.setDefaultTimeout(5500);
  const errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  ctx.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    await turns(dm);
    const popup = dm.waitForEvent('popup');
    await click(dm, '[data-project]');
    const tv = await popup;
    await expect(tv.locator('.battle-token.active b')).toHaveText('5');
    await expect(tv.locator('body')).not.toContainText(
      /Секрет мастера|Скрытый свет|Защита|Здоровье/,
    );
    await healthAndRestart(dm, tv);
    await layout(dm);
    await movement(dm, tv);
    for (const id of ['workshop-repairer', 'last-guardian']) {
      await dm.locator('#cast-select select').selectOption(id);
      await click(dm, '[data-project]');
      for (let i = 0; i < 3; i++) await click(dm, '[data-turn]');
      await expect(tv.locator('.battle-token.active b')).toHaveText('4');
      await expect(dm.locator('[data-hit]')).toBeVisible();
      await expect(tv.locator('.battle-transfer')).toHaveCount(0);
    }
    await rolls(dm, tv);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
