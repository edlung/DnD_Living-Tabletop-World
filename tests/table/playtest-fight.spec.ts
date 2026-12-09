import { expect, test, type Page } from '@playwright/test';

/**
 * The playtest of 2026-12-09, findings 2 and 10: a turn does not pass over damage that was not
 * applied, and a hero with no phone is the book's — its hit points from the first round, its
 * weapons rolled by the book.
 */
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

async function type(page: Page, number: string): Promise<void> {
  for (const key of number) await page.locator(`.keypad [data-key="${key}"]`).click();
  await page.locator('.keypad [data-key="ok"]').click();
}

const turnOf = (page: Page) => page.locator('.faces li.is-turn .face').getAttribute('aria-label');
const hpOf = async (page: Page) =>
  Number((await page.locator('.slip .slip-hp b').innerText()).split('/')[0]);

test('«Следующий ход» does not pass over damage that waits', async ({ page }) => {
  await startFight(page);
  const foe = page.locator('.faces li.side-hostile .face').first();
  const hero = page.locator('.faces li.side-party .face').first();
  await foe.click();
  const before = await hpOf(page);
  const turn = await turnOf(page);

  // Damage typed for a hero, its target not chosen yet.
  await hero.click();
  await page.getByRole('button', { name: 'Урон: ввести число' }).click();
  await type(page, '4');
  await expect(page.locator('.slip h3')).toHaveText('Урон 4: по кому?');
  await page.locator('[data-act="fight-next"]').click();
  const ask = page.locator('.slip-warn.is-owed');
  await expect(ask).toContainText('Урон 4 ждёт цели');
  expect(await turnOf(page)).toBe(turn);
  await page.locator('.target-btn.side-hostile').first().click();
  await expect(page.locator('.slip .slip-hp b')).toContainText(`${String(before - 4)}/`);

  // A hit whose damage is on the slip and not applied: the turn waits, one press does both.
  await hero.click();
  await page.getByRole('button', { name: 'Атака: ввести число' }).click();
  await type(page, '30');
  await page.locator('.target-btn.side-hostile').first().click();
  await expect(page.locator('.verdict')).toContainText(/Попадание|Критическое/);
  await page.getByRole('button', { name: 'Ввести урон' }).click();
  await type(page, '3');
  await page.locator('[data-act="fight-next"]').click();
  await expect(ask).toContainText('Урон 3 не снят');
  expect(await turnOf(page)).toBe(turn);
  await ask.getByRole('button', { name: 'Снять 3 и передать ход' }).click();
  await expect(page.locator('.faces li.is-turn .face')).not.toHaveAttribute(
    'aria-label',
    turn ?? '',
  );
  await foe.click();
  expect(await hpOf(page)).toBe(before - 7);

  // «Забыть урон» passes the turn and leaves the target as it was (another hero: this one's
  // damage would go to its last target at once).
  await page.locator('.faces li.side-party .face').nth(1).click();
  await page.getByRole('button', { name: 'Урон: ввести число' }).click();
  await type(page, '5');
  const second = await turnOf(page);
  await page.locator('[data-act="fight-next"]').click();
  await page.locator('[data-act="fight-next-drop"]').click();
  expect(await turnOf(page)).not.toBe(second);
  await foe.click();
  expect(await hpOf(page)).toBe(before - 7);
});

test('the book rolls the weapons of a hero with no phone', async ({ page }) => {
  await startFight(page);
  await page.locator('.faces li.side-party .face').first().click();
  await expect(page.locator('.slip .slip-hp')).toContainText('ведёт мастер');
  const attack = page.locator('.slip [data-act="fight-attack"]').first();
  await expect(attack).toContainText('к попаданию');
  await attack.click();
  await page.locator('.target-btn.side-hostile').first().click();
  const anyway = page.getByRole('button', { name: 'Всё равно бросить' });
  if (await anyway.isVisible()) await anyway.click();
  const close = page.getByRole('button', { name: 'Закрыть результат' });
  if (await close.isVisible().catch(() => false)) await close.click();
  await expect(page.locator('.throw')).toHaveCount(0, { timeout: 15_000 });
  const verdict = page.locator('.verdict b');
  await expect(verdict).toHaveText(/Попадание|Промах|Критическое попадание/);
  // A hit offers the weapon's own damage dice.
  if ((await verdict.innerText()) !== 'Промах')
    await expect(page.locator('[data-act="fight-damage-roll"]')).toContainText('Бросить урон');
});
