import { expect, type Locator, type Page } from '@playwright/test';

import { expectServedArt } from './served-art.ts';

export const companions = ['Ася', 'Тэс', 'Финн'] as const;

export async function portraitSource(holder: Locator) {
  const face = holder.locator('img.medallion-portrait');
  await expect(face).toHaveCSS('object-position', '50% 0%');
  await expect(face).toHaveCSS('object-fit', 'cover');
  await expect
    .poll(() =>
      face.evaluate((image: HTMLImageElement) => {
        const frame = image.getBoundingClientRect();
        return (
          image.naturalHeight > image.naturalWidth &&
          image.naturalWidth > 0 &&
          frame.width > 0 &&
          Math.abs(frame.width - frame.height) < 1
        );
      }),
    )
    .toBe(true);
  return face.getAttribute('src');
}

export async function checkChronicleModes(player: Page) {
  const original = player.viewportSize();
  const initialFont = await player.evaluate(() => document.documentElement.style.fontSize);
  const modes = player.locator('.chronicle-dialog[open] .book-views');
  const choices = [
    ['По главам', 'chapter'],
    ['Вся книга', 'volume'],
    ['Что мы знаем', 'known-lore'],
  ] as const;
  await player.setViewportSize({ width: 320, height: 568 });
  await player.evaluate(() => {
    document.documentElement.style.fontSize = '125%';
  });
  try {
    for (const [name, glyph] of choices) {
      const button = modes.getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      const icon = button.locator('.glyph');
      await expect(icon).toHaveCSS('mask-image', new RegExp('/assets/' + glyph + '-[\\w-]+\\.png'));
      const mask = await icon.evaluate((element) => getComputedStyle(element).maskImage);
      const src = /^url\("([^"]+)"\)$/.exec(mask)?.[1];
      if (!src) throw new Error('Missing chronicle icon for ' + name);
      const prefix = glyph === 'chapter' ? 'campaigns/lighthouse/' : '';
      await expectServedArt(player, src, prefix + 'glyphs/' + glyph + '.png');
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(modes.locator('[aria-pressed="true"]')).toHaveCount(1);
    }
    await modes.getByRole('button', { name: 'По главам', exact: true }).click();
  } finally {
    await player.evaluate((font) => {
      document.documentElement.style.fontSize = font;
    }, initialFont);
    if (original) await player.setViewportSize(original);
  }
}
