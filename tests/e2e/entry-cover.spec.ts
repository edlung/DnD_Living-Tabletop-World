import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

import { SIGN_IN_ORIGIN } from './support/sign-in.ts';

test.use({ baseURL: SIGN_IN_ORIGIN, locale: 'ru-RU', trace: 'off', screenshot: 'off' });

async function pixels(page: Page) {
  return sharp(await page.screenshot({ scale: 'css' }))
    .removeAlpha()
    .raw()
    .toBuffer();
}

test('the entry fields share a column and all four rounded corners reveal the desk', async ({
  page,
}) => {
  await page.goto('/');
  const cover = page.locator('.entry-cover');
  const login = page.getByLabel('Логин', { exact: true });
  await expect(login).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Isolate the painted silhouette from the soft shadow, which also darkens the wood.
  await page.addStyleTag({ content: '.entry-desk .entry-cover { box-shadow: none }' });
  for (const [width, height] of [
    [320, 680],
    [390, 844],
    [626, 854],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    const bounds = await cover.boundingBox();
    const field = await login.boundingBox();
    if (!bounds || !field) throw new Error('Entry cover or login field is missing');
    expect(field.x - bounds.x).toBeGreaterThan(bounds.width * 0.12);
    for (const other of [
      page.getByLabel('Пароль', { exact: true }),
      page.getByRole('button', { name: 'Войти', exact: true }),
    ]) {
      const box = await other.boundingBox();
      expect(box?.x).toBeCloseTo(field.x, 0);
      expect(box?.width).toBeCloseTo(field.width, 0);
    }

    const painted = await pixels(page);
    const hide = await page.addStyleTag({
      content: '.entry-desk .entry-cover { visibility: hidden }',
    });
    const wood = await pixels(page);
    await hide.evaluate((node) => {
      node.parentNode?.removeChild(node);
    });
    for (const x of [Math.ceil(bounds.x), Math.floor(bounds.x + bounds.width) - 1]) {
      for (const y of [Math.ceil(bounds.y), Math.floor(bounds.y + bounds.height) - 1]) {
        expect(y).toBeLessThan(height);
        const offset = (y * width + x) * 3;
        expect(
          [...painted.subarray(offset, offset + 3)],
          `paint at ${width}px, corner ${x},${y}`,
        ).toEqual([...wood.subarray(offset, offset + 3)]);
      }
    }
  }
});
