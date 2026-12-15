import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1560: a shorter way through the hero's card on a phone — the portrait is a banner
 * and the hit points are on the first screen, the attacks and the spells come before the
 * abilities, and a row of jumps under the header stays in view and takes the player to a part.
 */
test.use({ viewport: { width: 390, height: 844 } });

test('the card’s first screen holds the hit points; the jumps stay and lead to each part', async ({
  page,
}) => {
  await page.goto('/#player-lighthouse-asya');
  await expect(page.locator('.player .vitals')).toBeVisible();
  const box = async (selector: string) => {
    const found = await page.locator(selector).first().boundingBox();
    if (!found) throw new Error(`no ${selector}`);
    return found;
  };
  // The first screen, above the dice: the name, the hit points.
  const dice = await box('.player-dice');
  const vitals = await box('.vitals');
  expect(vitals.y + vitals.height).toBeLessThan(dice.y);
  expect((await box('.hero-plate')).height).toBeLessThan(270);

  // The order of the long column: what a turn needs first.
  const order = await page
    .locator('.sheet-main > .panel')
    .evaluateAll((panels: Element[]) =>
      panels.map((panel) => [...panel.classList].filter((name) => name !== 'panel').join(' ')),
    );
  expect(order.slice(0, 5)).toEqual([
    'attacks',
    'features',
    'spell-book',
    'checks',
    'skills-panel',
  ]);

  // Six jumps for a cleric with a path of her own, on one line, each a full target. The line holds
  // them in the wider system font of a Linux runner too.
  const jumps = page.locator('.card-jumps button:visible');
  await expect(jumps).toHaveText(['Атаки', 'Магия', 'Умения', 'Проверки', 'Вещи', 'Путь']);
  await expect(page.locator('.card-jumps')).not.toHaveClass(/is-rows/);
  const row = await box('.card-jumps');
  const line = (await box('.card-jumps button')).y;
  for (const jump of await jumps.all()) {
    const at = await jump.boundingBox();
    expect(at?.height).toBeGreaterThanOrEqual(40);
    expect(at?.y).toBeCloseTo(line, 0);
    expect((at?.x ?? 0) + (at?.width ?? 0)).toBeLessThanOrEqual(row.x + row.width + 1);
  }

  // A jump brings its part right under the head, which stays where it was.
  for (const [word, part] of [
    ['Проверки', '.panel.checks'],
    ['Вещи', '.panel.purse'],
    ['Путь', '.panel.growth'],
    ['Атаки', '.panel.attacks'],
  ] as const) {
    await page.locator('.card-jumps button', { hasText: word }).click();
    // The scroll is smooth: wait until the part has come to rest right under the head (a look
    // while it still moves would find it behind the head or far below).
    await expect
      .poll(
        async () => {
          const head = await box('.player-head');
          const offset = (await box(part)).y - (head.y + head.height);
          return offset >= -1 && offset < 24;
        },
        { timeout: 10_000 },
      )
      .toBe(true);
    expect((await box('.player-head')).y).toBeLessThanOrEqual(1);
  }
});

test('words wider than the line put the jumps in two rows of three, none past the edge', async ({
  page,
}) => {
  // Wider letters stand for a wider system font or larger text: an Android maker's font, a setting.
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const wide = document.createElement('style');
      wide.textContent = '.card-jumps button { letter-spacing: 0.2em; }';
      document.head.append(wide);
    });
  });
  await page.goto('/#player-lighthouse-asya');
  const jumps = page.locator('.card-jumps button:visible');
  await expect(jumps).toHaveCount(6);
  await expect(page.locator('.card-jumps')).toHaveClass(/is-rows/);
  const row = await page.locator('.card-jumps').boundingBox();
  if (!row) throw new Error('no jumps');
  const boxes = await jumps.evaluateAll((buttons: Element[]) =>
    buttons.map((button) => {
      const at = button.getBoundingClientRect();
      return { y: Math.round(at.y), left: at.left, right: at.right, height: at.height };
    }),
  );
  const tops = [...new Set(boxes.map((at) => at.y))];
  expect(tops.map((y) => boxes.filter((at) => at.y === y).length)).toEqual([3, 3]);
  for (const at of boxes) {
    expect(at.height).toBeGreaterThanOrEqual(40);
    expect(at.left).toBeGreaterThanOrEqual(row.x - 1);
    expect(at.right).toBeLessThanOrEqual(row.x + row.width + 1);
  }

  // The taller head still lets a jump bring its part right under it.
  await page.locator('.card-jumps button', { hasText: 'Путь' }).click();
  await expect
    .poll(
      async () => {
        const head = await page.locator('.player-head').boundingBox();
        const part = await page.locator('.panel.growth').first().boundingBox();
        if (!head || !part) return false;
        const offset = part.y - (head.y + head.height);
        return offset >= -1 && offset < 24;
      },
      { timeout: 10_000 },
    )
    .toBe(true);
});

test('a hero without spells has no jump to them', async ({ page }) => {
  await page.goto('/#player-lighthouse-finn');
  await expect(page.locator('.card-jumps button:visible')).toHaveText([
    'Атаки',
    'Умения',
    'Проверки',
    'Вещи',
    'Путь',
  ]);
  // The abilities and the saving throws roll as before, from their panel.
  await page.locator('.panel.checks .ability-save').first().click();
  await expect(page.locator('.throw')).toBeVisible();
});
