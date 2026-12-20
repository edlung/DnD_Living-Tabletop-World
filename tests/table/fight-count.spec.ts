import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1640 (ADR 0104): a book's fights are counted for the party that plays them. The
 * fight's page says what the count is — for how many heroes of which level, how long, what it
 * costs — the foes have the numbers the count gave and their leader a move, and the book's last
 * fight is the hard one.
 */
test('a fight’s page says what the book counted, and the leader has a move', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  const gauge = page.locator('.dm .fight-gauge');
  await expect(gauge).toHaveAttribute('data-kind', 'ordinary');
  await expect(gauge).toContainText('Обычный бой.');
  await expect(gauge).toContainText(/Расчёт для 4 героев 3-го уровня: около [34] раундов/);
  await expect(gauge).toContainText('отнимет около трети хитов партии');

  // The foes are the edition's, with the count's numbers: more than the ten hit points written.
  const keeper = page.locator('.dm .statblock', { hasText: 'Смотритель причала' }).first();
  const hits = Number(
    /Хиты\s*(\d+)/.exec((await keeper.locator('.statline').innerText()).replace(/\s+/g, ' '))?.[1],
  );
  expect(hits).toBeGreaterThan(30);
  await expect(keeper.locator('.foe-moves li')).toHaveCount(1);

  // Three players: the same fight counted for three.
  await page.getByRole('button', { name: 'Начало', exact: true }).click();
  await page
    .getByRole('group', { name: 'Сколько игроков за столом' })
    .getByRole('button', { name: '3' })
    .click();
  await page.locator('.bookmark[data-part="fights"]').click();
  await expect(page.locator('.dm .fight-gauge')).toContainText('Расчёт для 3 героев 3-го уровня');
  const fewer = Number(
    /Хиты\s*(\d+)/.exec(
      (
        await page
          .locator('.dm .statblock', { hasText: 'Смотритель причала' })
          .first()
          .locator('.statline')
          .innerText()
      ).replace(/\s+/g, ' '),
    )?.[1],
  );
  expect(fewer).toBeLessThan(hits);
});

test('the book’s last fight is the hard one, and says when the table is below its level', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  // The last of the book's fights: turned to from the first.
  for (let i = 0; i < 6; i += 1) {
    if ((await page.locator('.dm .fight-gauge').getAttribute('data-kind')) === 'final') break;
    await page.locator('.dm [data-act="next"]').click();
  }
  const gauge = page.locator('.dm .fight-gauge');
  await expect(gauge).toHaveAttribute('data-kind', 'final');
  await expect(gauge).toContainText('Финальный бой книги: трудный.');
  await expect(gauge).toContainText('отнимет больше половины хитов партии');
  await expect(gauge).toContainText('Стол сейчас на 3-м уровне — бой будет тяжелее');
  const boss = page.locator('.dm .statblock').first();
  await expect(boss.locator('.foe-moves li')).toHaveCount(2);
  await expect(boss.locator('.foe-moves')).toContainText('Тяжёлый удар (перезарядка 5–6)');
  await expect(boss.locator('.foe-moves')).toContainText('Собраться (один раз за бой)');
  // What it gives back is a fifth of the hit points the count gave, not of the edition's.
  const back = Number(
    /восстанавливает (\d+) хит/.exec(await boss.locator('.foe-moves').innerText())?.[1],
  );
  expect(back).toBeGreaterThan(20);

  // In the fight the leader's slip has the moves beside the attacks.
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  await page.locator('.faces li.side-hostile .face').first().click();
  await expect(page.locator('.slip .foe-moves li')).toHaveCount(2);
});
