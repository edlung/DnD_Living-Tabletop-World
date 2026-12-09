import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stages 1250 and 1340 (ADR 0078): a fight at the table. Started from the book, it becomes
 * one sheet across the book and goes to the TV — the map, the figures, whose turn, a condition,
 * the last line, never a hit point. The book suggests and the DM decides: an attack against armour
 * class, damage in one press, a number typed, a condition with rounds, a creature joining; ended, a
 * summary; closed, the fight is ready again.
 */

/** The fight's own dice close by themselves; a test does not wait for them. */
async function closeThrow(page: Page): Promise<void> {
  const close = page.getByRole('button', { name: 'Закрыть результат' });
  if (await close.isVisible().catch(() => false)) await close.click();
  await expect(page.locator('.throw')).toHaveCount(0, { timeout: 15_000 });
}

async function startFight(page: Page): Promise<void> {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
}

const face = (page: Page, side: 'party' | 'hostile') =>
  page.locator(`.faces li.side-${side} .face`).first();

test('a fight on one sheet, from the start to its summary, and on the TV', async ({
  page,
  context,
}) => {
  const tv = await context.newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto('/#tv-lighthouse');
  await startFight(page);

  const faces = page.locator('.faces li');
  const figures = await faces.count();
  expect(figures).toBeGreaterThan(2);
  await expect(page.locator('.faces .face-flag')).toHaveText('Ходит');
  const onTv = tv.locator('.tv .tv-stage > :not(.is-leaving) .board [data-token]');
  await expect(onTv).toHaveCount(figures);
  await expect(tv.locator('.tv')).not.toContainText(/\d+\s*\/\s*\d+/);

  // A hero's attack the player said aloud: typed, a target, the outcome against armour class.
  await face(page, 'party').click();
  await page.getByRole('button', { name: 'Атака: ввести число' }).click();
  for (const key of ['2', '0']) await page.locator(`.keypad [data-key="${key}"]`).click();
  await page.locator('.keypad [data-key="ok"]').click();
  await expect(page.locator('.slip h3')).toHaveText('Атака 20: по кому?');
  await page.locator('.target-btn.side-hostile').first().click();
  await expect(page.locator('.verdict')).toContainText(/Попадание|Критическое/);
  await page.getByRole('button', { name: 'Ввести урон' }).click();
  await page.locator('.keypad [data-key="3"]').click();
  await page.locator('.keypad [data-key="ok"]').click();
  await page.locator('[data-act="fight-apply"]').click();
  await expect(page.locator('.slip-done')).toHaveText('Снято: 3 хита.');
  await expect(tv.locator('.tv-fight-event')).toContainText('попадает по цели');
  await expect(tv.locator('.tv')).not.toContainText(/\d+\s*\/\s*\d+/);

  // A foe's attack: the book rolls it and says the outcome.
  await page.getByRole('button', { name: 'Готово' }).click();
  await face(page, 'hostile').click();
  await page.locator('[data-act="fight-attack"]').first().click();
  await page.locator('.target-btn.side-party').first().click();
  const anyway = page.getByRole('button', { name: 'Всё равно бросить' });
  if (await anyway.isVisible()) await anyway.click();
  await closeThrow(page);
  await expect(page.locator('.verdict b')).toHaveText(/Попадание|Промах|Критическое попадание/);
  await page.locator('.slip-back').click();

  // A condition for two rounds: on the board, on the TV, gone after its creature's turns.
  await face(page, 'hostile').click();
  await page.locator('[data-act="fight-conditions"]').click();
  await page.locator('[data-rounds="2"]').click();
  await page.locator('[data-condition="prone"]').click();
  await expect(page.locator('.cond-chip')).toContainText('Сбит с ног');
  await expect(tv.locator('.token-tag')).toHaveText('Сбит с ног');

  // A creature joins; the fight survives a reload.
  await page.locator('[data-act="fight-join-open"]').click();
  await page.locator('[data-act="fight-join"][data-kind="foe"]').first().click();
  await expect(faces).toHaveCount(figures + 1);
  await expect(onTv).toHaveCount(figures + 1);
  const round = page.locator('.round-label b');
  for (let i = 0; i < 40 && (await round.textContent()) !== '3'; i += 1)
    await page.locator('[data-act="fight-next"]').click();
  await expect(round).toHaveText('3');
  await expect(tv.locator('.token-tag')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.faces li')).toHaveCount(figures + 1);

  // The end: the summary, then the fight is ready again and the TV back at the place.
  await page.locator('[data-act="fight-end-ask"]').click();
  await page.getByRole('button', { name: 'Закончить и подвести итог' }).click();
  await expect(page.locator('.summary-lead')).toContainText('Раундов: 3');
  await expect(page.locator('.summary-table tbody tr')).toHaveCount(figures + 1);
  await expect(onTv).toHaveCount(0);
  await page.getByRole('button', { name: 'Закрыть итог' }).click();
  await expect(page.getByRole('button', { name: 'Начать бой' })).toBeVisible();
});

test('a figure moved next to its target is in reach; one far away is said first', async ({
  page,
}) => {
  await startFight(page);
  await face(page, 'hostile').click();
  const foe = page.locator('.fsheet [data-token].is-picked');
  await page.locator('[data-act="fight-attack"]').first().click();
  const hero = page.locator('.fsheet [data-token].side-party').first();
  await hero.scrollIntoViewIfNeeded();
  const to = await hero.boundingBox();
  const from = await foe.boundingBox();
  if (!to || !from) throw new Error('no figures');
  // Next to the hero: one square to its right.
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  // Let go once the board has registered the drag.
  await page.mouse.move(to.x + to.width * 1.5, to.y + to.height / 2, { steps: 16 });
  await expect(foe).toHaveClass(/is-dragging/);
  await page.mouse.up();
  // «5 фт» exactly: «15 фт» also contains it.
  await expect(page.locator('.target-btn.side-party').first().locator('small')).toHaveText(/^5 фт/);
  await expect(page.locator('.board-cell.is-reach')).not.toHaveCount(0);
  await page.locator('.target-btn.side-party').first().click();
  await expect(page.locator('.slip-warn')).toHaveCount(0);
  await closeThrow(page);
  await expect(page.locator('.verdict')).toBeVisible();
});
