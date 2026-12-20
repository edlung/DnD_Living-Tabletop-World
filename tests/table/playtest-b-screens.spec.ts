import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * The playtest of 2026-12-09, findings 18, 21, 24 and 26: the TV read from the sofa (a handout in
 * upright type, page by page; short names in a fight), a hero's code from the head of the page,
 * the card that asks before another hero is chosen and names its tools, and the night page's
 * tiles and the throw's «Закрыть».
 */
const crown = fileURLToPath(
  new URL('../../apps/table/packs-out/marrow-crown.ltwbook', import.meta.url),
);

test('a long handout goes to the TV page by page, in upright type of 4 % of its height', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('input[data-add]').setInputFiles(crown);
  await expect(page.locator('.shelf-book[data-book="marrow-crown"]')).toBeVisible();
  await page.goto('/#dm-marrow-crown');
  const tv = await page.context().newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-marrow-crown');

  await page.locator('.bookmark[data-part="clues"]').click();
  const handout = page.locator('details.handout').filter({ hasText: 'Лист глубины и запаса' });
  await handout.locator('.cast').click();
  const said = page.locator('.toast').filter({ hasText: 'Раздатка на ТВ' });
  await expect(said.last()).toContainText('страница 1 из');
  const paper = tv.locator('.tv-paper').last();
  await expect(paper.locator('.tv-paper-page')).toHaveText(/^1 \/ \d$/);
  const type = await paper.locator('.tv-paper-text').evaluate((el) => {
    const style = getComputedStyle(el);
    return { size: parseFloat(style.fontSize), italic: style.fontStyle, family: style.fontFamily };
  });
  expect(type.size).toBeGreaterThanOrEqual(0.04 * 720 - 0.5);
  expect(type.italic).toBe('normal');
  // Nothing of the page is cut by the paper's edge.
  expect(
    await paper.evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    'the page fits its paper',
  ).toBe(true);
  const first = await paper.locator('.tv-paper-text').innerText();

  await handout.locator('.cast').click();
  await expect(said.last()).toContainText('страница 2 из');
  const next = tv.locator('.tv-paper').last();
  await expect(next.locator('.tv-paper-page')).toHaveText(/^2 \/ \d$/);
  expect(await next.locator('.tv-paper-text').innerText()).not.toBe(first);
  await tv.close();
});

test('a fight on the TV names its figures shortly, on the strip and on the map', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  const tv = await page.context().newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  const names = tv.locator('.tv-fight').last().locator('.tv-order-name');
  await expect(names.first()).toBeVisible({ timeout: 10_000 });
  for (const name of await names.allInnerTexts()) expect(name.trim()).not.toMatch(/\s\D/);
  const size = await names.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(0.022 * 720);
  // No name on the strip is cut.
  expect(
    await names.evaluateAll((all) => all.every((el) => el.scrollWidth <= el.clientWidth + 1)),
  ).toBe(true);
  const labels = tv.locator('.tv-fight').last().locator('.token-name');
  expect(await labels.count()).toBe(await names.count());
  await tv.close();
});

test('the hero’s code opens large from the portrait and from «Код игроку»', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const hero = page.locator('.hero-page').first();
  for (const opener of [hero.locator('.face-code'), hero.locator('.code-open')]) {
    await opener.click();
    const overlay = page.locator('.qr-overlay');
    await expect(overlay.locator('svg.qr')).toBeVisible();
    const close = overlay.getByRole('button', { name: 'Закрыть' });
    // A dark button on the white sheet, not cream on white.
    expect(await close.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      'rgb(22, 18, 14)',
    );
    await close.click();
    await expect(overlay).toHaveCount(0);
  }
});

test('the card asks before another hero, names its tools and dims attacks at 0', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse');
  await page.locator('.picker-hero').first().click();
  const card = page.locator('.player');
  await expect(card.locator('.hp-now')).toBeVisible();
  const address = page.url();
  await expect(card.locator('.player-tools')).toContainText('Звук');

  await card.getByRole('button', { name: 'Другой герой' }).click();
  const ask = page.getByRole('dialog', { name: 'Сменить героя?' });
  await expect(ask).toContainText('останется на телефоне');
  await ask.getByRole('button', { name: 'Остаться' }).click();
  await expect(ask).toHaveCount(0);
  expect(page.url()).toBe(address);

  // At 0 hit points the attacks are dimmed and say why.
  const hp = Number(await card.locator('.hp-now').innerText());
  await card.locator('.hp-open').click();
  const sheet = page.getByRole('dialog', { name: 'Хиты' });
  for (const key of String(hp)) await sheet.locator(`[data-key="${key}"]`).click();
  await sheet.getByRole('button', { name: 'Урон' }).click();
  await expect(card.locator('.hp-now')).toHaveText('0');
  await expect(card.locator('.attacks-down')).toBeVisible();
  expect(
    Number(
      await card
        .locator('.attacks .weapon')
        .first()
        .evaluate((el) => getComputedStyle(el).opacity),
    ),
  ).toBeLessThan(0.7);

  await card.getByRole('button', { name: 'Другой герой' }).click();
  await ask.getByRole('link', { name: 'Сменить героя' }).click();
  await expect(page).toHaveURL(/#player-lighthouse$/);
});

test('at night the fight’s tiles are dim glass, and a closed throw leaves the page deaf a moment', async ({
  page,
}) => {
  await page.setViewportSize({ width: 766, height: 799 });
  await page.goto('/#dm-lighthouse');
  await page.locator('[data-act="night"]').click();
  await expect(page.locator('.dm')).toHaveAttribute('data-night', 'on');

  // The throw's «Закрыть» stands over the bookmarks' row here: a press right after it closes
  // does not reach «Ночь» under it.
  await page
    .locator('.tray [data-fold]')
    .click({ timeout: 1500 })
    .catch(() => null);
  await page.locator('.tray [data-die="20"]').click();
  await page.locator('.tray [data-where="self"]').click();
  const close = page.locator('.end-throw');
  await close.waitFor();
  const box = await close.boundingBox();
  if (!box) throw new Error('no close button');
  await close.click();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('.dm')).toHaveAttribute('data-night', 'on');
  await page.waitForTimeout(700);

  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  await page.locator('.faces li.side-party .face').first().click();
  await page.locator('[data-act="fight-conditions"]').first().click();
  const glaze = 'rgba(255, 255, 255, 0.05)';
  expect(
    await page
      .locator('.cond-pick')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe(glaze);
});
