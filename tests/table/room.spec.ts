import { expect, test } from '@playwright/test';

import { toPage } from './evening-steps.ts';
import { begin, openBook, press, seen, tab } from './the-book.ts';

/**
 * The room around the book (ADR 0083): reading by candlelight and larger letters stay on this device
 * through a reload, and what is heard at the table is chosen, kept for the book and written down.
 */
test('the night page and the large letters stay on through a reload', async ({ page }) => {
  const errors = await openBook(page);
  const dm = page.locator('.dm');
  await expect(dm).toHaveAttribute('data-night', 'off');
  await toPage(page, 1, 1);
  const words = page.locator('.spread > .leaf.l .st .aloud').first();
  const size = () => words.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const ordinary = await size();

  await tab(page, 'table');
  await press(page, '[data-act="night"]');
  await expect(dm).toHaveAttribute('data-night', 'on');
  await press(page, '[data-act="g-letters"][data-size="1.3"]');
  await expect(page.locator('[data-act="g-letters"][data-size="1.3"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await tab(page, 'story');
  expect((await size()) / ordinary).toBeCloseTo(1.3, 1);
  // What is read aloud is light on the dark page.
  const light = await words.evaluate((el) =>
    (getComputedStyle(el).color.match(/\d+/g) ?? []).slice(0, 3).reduce((a, b) => a + Number(b), 0),
  );
  expect(light).toBeGreaterThan(400);

  await page.reload();
  await expect(dm).toHaveAttribute('data-night', 'on');
  await expect(words).toBeVisible();
  expect((await size()) / ordinary).toBeCloseTo(1.3, 1);
  await tab(page, 'table');
  await expect(page.locator('[data-act="night"]')).toContainText('при свете дня');
  await expect(page.locator('[data-act="g-letters"][data-size="1.3"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(errors).toEqual([]);
});

test('what is heard at the table is chosen, kept and written down', async ({ page }) => {
  const errors = await openBook(page);
  // The chronicle writes while an evening goes on; a sound tried while reading begins none.
  await tab(page, 'table');
  await press(page, '[data-act="ambience"][data-arg="wind"]');
  await expect(page.locator('.leaf.r .run')).toContainText('Вечер не начат');
  await press(page, '[data-act="ambience"][data-arg=""]');
  await tab(page, 'gather');
  await begin(page);
  await tab(page, 'table');
  const sound = (kind: string) => page.locator(`[data-act="ambience"][data-arg="${kind}"]`);
  await expect(sound('')).toHaveAttribute('aria-pressed', 'true');
  await sound('rain').click();
  await expect(sound('rain')).toHaveAttribute('aria-pressed', 'true');
  await expect(sound('')).toHaveAttribute('aria-pressed', 'false');

  await page.reload();
  await expect(seen(page, '.tabs .on')).toHaveAttribute('data-tab', 'table');
  await expect(sound('rain')).toHaveAttribute('aria-pressed', 'true');
  await tab(page, 'journal');
  await expect(page.locator('.annals li').filter({ hasText: 'Звук стола: Дождь' })).toHaveCount(1);
  await expect(page.locator('.annals li').filter({ hasText: 'Звук стола: Ветер' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
