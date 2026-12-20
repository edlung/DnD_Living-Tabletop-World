import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1390 (ADR 0083): the night page and the large type among the bookmarks, kept on the
 * device; the table's sound picked in the TV's menu, kept for the book and written in the log.
 */
test('the night page and the large type stay on through a reload', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  const dm = page.locator('.dm');
  await expect(dm).toHaveAttribute('data-night', 'off');
  await page.getByRole('button', { name: 'Ночь' }).click();
  await expect(dm).toHaveAttribute('data-night', 'on');
  await page.locator('.bookmark[data-part="story"]').click();
  await page.locator('[data-act="next"]').click();
  // The read-aloud box is dark at night: its text stays light on it.
  const dark = await page
    .locator('.aloud')
    .first()
    .evaluate((el) => {
      const [r, g, b] = (
        getComputedStyle(el.closest('.page') ?? el).backgroundColor.match(/\d+/g) ?? []
      ).map(Number);
      return (r ?? 255) + (g ?? 255) + (b ?? 255) < 200;
    });
  expect(dark).toBe(true);

  await page.getByRole('button', { name: 'Шрифт' }).click();
  await expect(dm).toHaveAttribute('data-type', 'large');
  expect(
    await page.locator('.page.left .page-body').evaluate((el) => getComputedStyle(el).zoom),
  ).toBe('1.15');

  await page.reload();
  await expect(dm).toHaveAttribute('data-night', 'on');
  await expect(dm).toHaveAttribute('data-type', 'large');
  await expect(page.getByRole('button', { name: 'Ночь' })).toHaveAttribute('aria-pressed', 'true');
});

test('the table’s sound is picked in the TV’s menu, kept and written in the log', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  // The log writes while an evening goes on; a sound tried while reading begins none.
  await page.locator('.bookmark[data-part="story"]').click();
  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await page.locator('[data-monitor="menu"]').click();
  const sounds = page.getByRole('group', { name: 'Звук стола' });
  await expect(sounds.getByRole('button', { name: 'Тишина' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await sounds.getByRole('button', { name: 'Дождь' }).click();
  await expect(sounds.getByRole('button', { name: 'Дождь' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(sounds.getByRole('button', { name: 'Тишина' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await page.reload();
  await page.locator('[data-monitor="menu"]').click();
  await expect(
    page.getByRole('group', { name: 'Звук стола' }).getByRole('button', { name: 'Дождь' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Журнал вечеров' }).click();
  await expect(
    page.locator('.journal-evening li').filter({ hasText: 'Звук стола: Дождь' }),
  ).toHaveCount(1);
});
