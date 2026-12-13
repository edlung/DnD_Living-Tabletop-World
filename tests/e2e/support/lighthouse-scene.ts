import { expect, type Locator, type Page } from '@playwright/test';

/** Exercise the player projection through the same dock, cards and party roster a player sees. */
export async function checkHarborScene(player: Page) {
  const book = player.locator('#sheet-player-book');
  await book
    .locator('.folio-bookmarks')
    .getByRole('button', { name: 'Место', exact: true })
    .click();
  await book.locator('.folio-scene-ribbon').click();
  const scene = player.locator('.lighthouse-scene');
  await expect(scene.getByRole('heading', { name: 'Фонарная Гавань' })).toBeVisible();
  const cast = scene.locator('.world-objects');
  const filters = scene.locator('.scene-categories');
  const people = filters.getByRole('button', { name: /Персонажи/ });
  await expect(people).toHaveAttribute('aria-pressed', 'true');
  await expect(cast.getByRole('button').first()).toHaveAccessibleName('Ася Вереск');
  await expect(scene.locator('.scene-party')).not.toHaveAttribute('open', '');
  await expect(scene.getByRole('button', { name: 'Попросить паузу' })).toBeVisible();

  for (const width of [1440, 320]) {
    await player.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await expect
      .poll(() =>
        scene.evaluate((el) => {
          const box = (selector: string) => el.querySelector(selector)?.getBoundingClientRect();
          const panorama = box('.scene-panorama'),
            register = box('.scene-register'),
            side = box('.scene-sidebar');
          const first = box('.object-button');
          if (!panorama || !register || !side || !first) return false;
          return (
            panorama.bottom <= register.top &&
            first.left >= register.left - 1 &&
            first.right <= register.right + 1 &&
            (side.left >= register.right || side.top >= register.bottom) &&
            el.scrollWidth <= el.clientWidth + 1
          );
        }),
      )
      .toBe(true);
    await expect
      .poll(() =>
        filters.locator('button').evaluateAll((buttons) =>
          buttons.every((button) => {
            const rect = button.getBoundingClientRect();
            return (
              rect.height >= 44 &&
              rect.left >= 0 &&
              rect.right <= innerWidth &&
              button.scrollWidth <= button.clientWidth + 1
            );
          }),
        ),
      )
      .toBe(true);
  }
  await scene.getByRole('button', { name: 'За столом', exact: true }).click();
  await expect(scene.locator('.scene-sidebar')).toBeFocused();
  await expect(scene.getByRole('button', { name: 'Попросить паузу' })).toBeInViewport();
  await player.setViewportSize({ width: 1440, height: 900 });
  await player.mouse.move(0, 0);
  const selectedBackground = await people.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(selectedBackground).toMatch(/^rgb\(/);
  await people.hover();
  await expect(people).toHaveCSS('background-color', selectedBackground);
  await expect(people).toHaveCSS('opacity', '1');
  await filters.getByRole('button', { name: /Существа/ }).click();
  for (const width of [1440, 768, 390, 320]) {
    await player.setViewportSize({ width, height: 900 });
    await expect.poll(() => cast.evaluate(creaturesCentered)).toBe(true);
  }
  await player.setViewportSize({ width: 1440, height: 900 });
  const creatures = await cast.locator('.name-plate strong').allTextContents();
  expect(creatures.length).toBeGreaterThan(1);
  expect(new Set(creatures).size).toBe(creatures.length);
  await filters.getByRole('button', { name: /Объекты/ }).click();
  await cast.getByRole('button').first().click();
  const details = player.locator('dialog.entity-folio:modal');
  await expect(details).toBeVisible();
  await player.keyboard.press('Escape');
  await scene.locator('.scene-party summary').click();
  await expect(scene.locator('.party-rail').getByRole('button', { name: /Финн/ })).toBeVisible();
  await scene.locator('.exit-button').first().click();
  await expect(details).toBeVisible();
  await player.keyboard.press('Escape');
  await expect(scene.getByRole('heading', { name: 'Фонарная Гавань' })).toBeVisible();
  await people.click();
  await cast.getByRole('button', { name: /Капитан Руна/ }).click();
  await details.getByRole('button', { name: 'Поговорить', exact: true }).click();
  const conversation = scene.locator('.dialogue-panel');
  await expect(conversation).toBeVisible();
  await expect(details).toBeHidden();
  for (const width of [1440, 320]) {
    await player.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    const panel = await conversation.boundingBox(),
      gallery = await scene.locator('.scene-register').boundingBox();
    expect(panel && gallery && panel.y + panel.height <= gallery.y + 1).toBe(true);
  }
  await conversation.getByRole('button', { name: 'Закончить разговор' }).click();
  await player.setViewportSize({ width: 1440, height: 900 });
  await player.locator('#dock-player-book').click();
}

/** The last step replaces Next with the actual creation action in the same column. */
export async function checkBuilderFooter(form: Locator) {
  const buttons = form.locator('.builder-footer-actions button');
  await expect(buttons).toHaveCount(2);
  await expect
    .poll(() =>
      buttons.evaluateAll(([back, forward]) => {
        if (!back || !forward) return false;
        const left = back.getBoundingClientRect(),
          right = forward.getBoundingClientRect();
        return (
          Math.abs(left.top - right.top) <= 1 &&
          Math.abs(left.height - right.height) <= 1 &&
          Math.abs(left.width - right.width) <= 1 &&
          left.height >= 44 &&
          left.right + 8 <= right.left + 1 &&
          left.left >= 0 &&
          right.right <= innerWidth + 1 &&
          right.bottom <= innerHeight + 1
        );
      }),
    )
    .toBe(true);
}

/** Measure the actual ink, independently of the CSS anchor. Two feet can be far apart. */
function creaturesCentered(list: Element) {
  const rowEdges = new Map<number, { left: number; right: number }>();
  const listBox = list.getBoundingClientRect();
  const cards = [...list.querySelectorAll('.object-button')];
  if (!cards.length) return false;
  for (const card of cards) {
    const box = card.getBoundingClientRect();
    const y = Math.round(box.top);
    const row = rowEdges.get(y);
    rowEdges.set(y, {
      left: Math.min(row?.left ?? box.left, box.left),
      right: Math.max(row?.right ?? box.right, box.right),
    });
    const image = card.querySelector<HTMLImageElement>('img.miniature-art');
    if (!image?.naturalWidth) return false;
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = Math.round((c.width * image.naturalHeight) / image.naturalWidth);
    const ctx = c.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(image, 0, 0, c.width, c.height);
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
    let left = c.width,
      right = -1;
    for (let i = 3; i < pixels.length; i += 4) {
      if ((pixels[i] ?? 0) < 135) continue;
      const x = ((i - 3) / 4) % c.width;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    const art = image.getBoundingClientRect();
    const painted = art.left + ((right + left + 1) / (2 * c.width)) * art.width;
    if (right < 0 || Math.abs(painted - (box.left + box.right) / 2) > 1.5) return false;
  }
  return [...rowEdges.values()].every(
    (r) => Math.abs((r.left + r.right - listBox.left - listBox.right) / 2) <= 1,
  );
}
