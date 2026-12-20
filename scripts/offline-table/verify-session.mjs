import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { contents, openTV } from './verify-stage.mjs';

async function encounter(dm) {
  const click = (selector) => dm.locator(selector).click();
  const battle = async () => {
    await openTV(dm);
    await click('[data-kind=battle]');
  };
  const cell = (index) => dm.locator('.move-square').nth(index);
  const first = dm.locator('#cast-preview .battle-token').first();
  await battle();
  await click('[data-private-battle]');
  assert.equal(dm.context().pages().length, 1);
  await click('[data-move]');
  await cell(31).click();
  await expect(dm.locator('[data-confirm-move]')).toBeDisabled();
  await expect(dm.locator('[data-destination]')).toContainText('занята');
  await cell(21).press('ArrowRight');
  await click('[data-confirm-move]');
  await expect(first).toHaveAttribute('style', /left:\s*25%/);
  await expect(dm.locator('[data-restart]')).toBeVisible();
  await dm.reload();
  await battle();
  const opened = dm.waitForEvent('popup');
  await click('[data-project]');
  const tv = await opened;
  const token = tv.locator('.battle-token').first();
  await expect(token).toHaveAttribute('style', /left:\s*25%/);
  await click('[data-move]');
  await cell(25).click();
  await expect(token).toHaveAttribute('style', /left:\s*25%/);
  await click('[data-cancel-move]');
  await expect(first).toHaveAttribute('style', /left:\s*25%/);
  await click('[data-move]');
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [390, 844],
  ]) {
    await dm.setViewportSize({ width, height });
    await expect(dm.locator('.move-square')).toHaveCount(80);
    assert.ok(
      await dm
        .locator('.battle-editor')
        .evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
    );
    await expect(dm.locator('[data-confirm-move]')).toBeInViewport();
  }
  await cell(26).click();
  await click('[data-confirm-move]');
  await expect(token).toHaveAttribute('style', /left:\s*65%/);
  for (let i = 0; i < 5; i++) await click('[data-turn]');
  const caption = tv.locator('.battle-caption');
  await expect(caption).toContainText('Раунд 2');
  await click('[data-previous-turn]');
  await expect(caption).toContainText('Раунд 1');
  await expect(caption).toContainText('Помощник');
  await click('[data-kind=map]');
  await click('[data-project]');
  await click('[data-kind=battle]');
  await click('[data-private-battle]');
  await click('[data-turn]');
  await dm.setViewportSize({ width: 320, height: 480 });
  await click('[data-battle-stats] summary');
  await expect(dm.locator('[data-battle-stats] p').first()).toBeInViewport();
  await click('[data-battle-stats] summary');
  await expect(tv.locator('.frame-map')).toBeVisible();
  await click('[data-project]');
  await expect(caption).toContainText('Раунд 2');
  await expect(tv.locator('body')).not.toContainText('Защита');
  await click('[data-move]');
  await tv.close();
  await expect(dm.locator('.battle-editor')).toHaveCount(0);
  await expect(dm.locator('[data-turn]')).toBeHidden();
  await click('[data-dismiss]');
}

async function playCheck(dm) {
  const click = (s) => dm.locator(s).click();
  await dm.keyboard.press('ArrowRight');
  await click('[data-action=guide]');
  const note = dm.locator('textarea');
  await note.fill('Сравнили часы');
  await click('.guide-tools [data-dice]');
  await dm.locator('[name=actor]').selectOption('asya');
  const reported = dm.locator('[name=reported]');
  const input = dm.locator('[name=total]');
  await dm.getByLabel('Всем на ТВ').check();
  await reported.check();
  await input.fill('9');
  await dm.locator('[name=actor]').selectOption('tess');
  await expect(input).toHaveValue('');
  await reported.uncheck();
  await expect(dm.getByLabel('Только я')).toBeChecked();
  await reported.check();
  await input.fill('9.5');
  await expect(dm.locator('#roll-form [type=submit]')).toBeDisabled();
  await input.press('Enter');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await input.fill('9');
  await click('#roll-form [type=submit]');
  const result = dm.locator('[data-recent-check]');
  await expect(result).toContainText('Сл 10 · Неудача');
  await expect(result).toContainText('дворник');
  assert.equal(dm.context().pages().length, 1);
  await expect(dm.locator('#throw')).toBeHidden();
  await note.fill('я'.repeat(4000));
  await click('[data-add-result]');
  await expect(result.locator('[role=status]')).toContainText('Недостаточно места');
  await expect(note).toHaveValue('я'.repeat(4000));
  await note.fill('Сравнили часы');
  await click('[data-add-result]');
  await click('[data-add-result]');
  await expect(note).toHaveValue(/^Сравнили часы\nТэс [^\n]+Неудача$/);
  await dm.getByRole('button', { name: 'Сохранить запись' }).click();
  await expect(dm.locator('.save-status')).toHaveText('Запись сохранена');
  await click('[data-contents]');
  await expect(dm.locator('[data-scene-link="1"]')).toContainText('Запись');
  await click('[data-scene-link="5"]');
  await click('[data-tab=guide]');
  await dm.locator('summary').filter({ hasText: 'Куда дальше' }).click();
  await click('[data-island="24"]');
  await click('[data-tab=guide]');
  await click('[data-recall]');
  await expect(dm.locator('[data-recap]')).toContainText('Сравнили часы');
  await dm.locator('[data-find-note]').fill('Омб');
  await expect(dm.locator('[data-recap]')).toBeHidden();
  await dm.locator('[data-find-note]').fill('ТЭС');
  await expect(dm.locator('[data-recap]')).toBeVisible();
  await contents(dm);
  await click('[data-scene-link="35"]');
  await click('[data-action=story]');
  await click('[data-tab=materials]');
  const endings = dm.locator('summary').filter({ hasText: 'Варианты финала кампании' });
  await endings.click();
  for (const text of [
    'Общий Маяк обновлён',
    'Создана сеть фонарей',
    'Согласована короткая пауза',
    'Выбрана безопасная стоянка',
  ]) {
    const heading = dm.locator('summary').filter({ hasText: text });
    await heading.click();
    await expect(heading.locator('..').locator('p')).not.toBeEmpty();
  }
}
async function sheetActions(context, sheet) {
  const a = await context.newPage(),
    b = await context.newPage();
  await a.goto(sheet.href);
  await b.goto(sheet.href);
  const click = (s) => a.locator(s).click();
  const apply = () => click('.adjust-hp button');
  const hp = a.locator('#hero-hp');
  await click('[data-adjust-hp]');
  await a.locator('[name=amount]').fill('4');
  await b.locator('[data-hp="-1"]').click();
  await expect(hp).toHaveText('23 / 24');
  await expect(a.locator('.adjust-hp button')).toBeDisabled();
  await expect(a.locator('[data-life-feedback]')).toContainText('Сверьте');
  await expect(a.locator('[name=amount]')).toHaveValue('4');
  await click('[data-life-renew]');
  await expect(a.locator('.adjust-hp output')).toContainText('23 → 19');
  await apply();
  await expect(hp).toHaveText('19 / 24');
  await click('[data-adjust-hp]');
  await a.locator('[name=amount]').fill('24');
  await apply();
  await expect(hp).toHaveText('0 / 24');
  await click('[data-adjust-hp]');
  await expect(a.getByRole('radio', { name: 'Лечение', exact: true })).toBeChecked();
  await a.locator('[name=amount]').fill('6');
  await apply();
  await expect(hp).toHaveText('6 / 24');
  await a.reload();
  await expect(hp).toHaveText('6 / 24');
  await click('#dice-open');
  await a.getByLabel('Всем на ТВ').check();
  await a.locator('[name=skill]').selectOption('insight');
  await expect(a.getByLabel('Только я')).toBeChecked();
  await expect(a.locator('#die-range')).toContainText('d20 +5');
  await click('#roll-form button');
  await expect(a.locator('.throw-caption h2')).toHaveText('Проницательность');
  await expect(a.locator('.throw-receipt .fine')).toHaveText('d20 +5');
  await expect(a.locator('[data-roll-route]')).toHaveText('Только я');
  assert.equal(context.pages().length, 3);
}

export async function checkSession(browser, entry, sheet) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1100, height: 780 },
  });
  const errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  ctx.on('request', (r) => {
    if (/^https?:|^wss?:/.test(r.url())) errors.push(r.url());
  });
  try {
    const dm = await ctx.newPage();
    await dm.goto(entry.href);
    await encounter(dm);
    await playCheck(dm);
    await sheetActions(ctx, sheet);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
