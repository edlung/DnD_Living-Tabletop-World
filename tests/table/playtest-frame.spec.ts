import { expect, test, type Locator, type Page } from '@playwright/test';

import { openBook, tab, tool } from './the-book.ts';

/**
 * The playtest of 2026-12-09, finding 8: on a tablet held wide the master's book fits the screen —
 * the document does not scroll, the bookmarks end above the screen's bottom with their names whole,
 * the seals keep one row and the tray of dice lies inside the screen. On a hero's sheet nothing lies
 * over the controls at its head.
 */
const tablets = [
  { width: 1280, height: 800 },
  { width: 1194, height: 834 },
  { width: 1024, height: 768 },
  { width: 901, height: 700 },
];

/** The bookmarks whose name runs past the mark's own edge. */
const cutNames = (page: Page) =>
  page.locator('.tabs button').evaluateAll((marks) =>
    marks
      .filter((mark) => {
        const [edge, name] = [mark, mark.querySelector('span') ?? mark].map((x) =>
          x.getBoundingClientRect(),
        );
        return edge && name && (name.bottom > edge.bottom || name.top < edge.top);
      })
      .map((mark) => mark.textContent),
  );

/** How many of these can be pressed anywhere: nothing lies over them. */
const free = (controls: Locator) =>
  controls.evaluateAll(
    (buttons) =>
      buttons.filter((b) => {
        const r = b.getBoundingClientRect();
        return [0.2, 0.5, 0.8].every((y) =>
          [0.2, 0.5, 0.8].every((x) =>
            b.contains(document.elementFromPoint(r.left + x * r.width, r.top + y * r.height)),
          ),
        );
      }).length,
  );

for (const size of tablets) {
  test(`the book fits a ${String(size.width)} × ${String(size.height)} screen`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openBook(page);
    await expect(page.locator('.tabs button')).toHaveCount(9);
    await tab(page, 'story');

    const frame = await page.evaluate(() => {
      const marks = [...document.querySelectorAll<HTMLElement>('.tabs button')];
      const seals = [...document.querySelectorAll<HTMLElement>('.leaf.r .seals > *')].filter(
        (seal) => seal.offsetParent !== null,
      );
      const row = document.querySelector<HTMLElement>('.leaf.r .seals');
      return {
        height: document.documentElement.scrollHeight,
        width: document.documentElement.scrollWidth,
        last: marks.at(-1)?.getBoundingClientRect().bottom ?? Infinity,
        small: marks.filter((mark) => mark.getBoundingClientRect().height < 36).length,
        seals: seals.length,
        rows: new Set(
          seals.map((seal) => {
            const box = seal.getBoundingClientRect();
            return Math.round((box.top + box.bottom) / 2 / 12);
          }),
        ).size,
        over: row ? row.scrollWidth - row.clientWidth : Infinity,
      };
    });
    expect(frame.height).toBe(size.height);
    expect(frame.width).toBe(size.width);
    expect(frame.last).toBeLessThanOrEqual(size.height);
    expect(frame.small).toBe(0);
    expect(frame.seals).toBe(5);
    expect(frame.rows).toBe(1);
    expect(frame.over).toBeLessThanOrEqual(0);
    if (size.width !== 1280) expect(await cutNames(page)).toEqual([]);

    // The scene's page has most of the screen's height for its words.
    const words = await page.locator('.leaf.l .story').boundingBox();
    expect(words?.height ?? 0).toBeGreaterThan(size.height * 0.6);

    // The tray, taken out, lies inside the screen with every die of it.
    await tool(page, 'dice');
    const dice = page.locator('.bk-dice .tray button');
    await expect(dice.first()).toBeVisible();
    for (const die of await dice.filter({ visible: true }).all())
      await expect(die).toBeInViewport({ ratio: 1 });
  });
}

for (const size of [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
]) {
  test(`the bookmarks’ names are whole at ${String(size.width)} × ${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openBook(page);
    expect(await cutNames(page)).toEqual([]);
  });
}

test('nothing lies over the head of a hero’s sheet, with and without a request', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#player-lighthouse-tess');
  // The portrait, the initiative and the vial.
  const controls = page.locator('.p-head button');
  await expect(controls).toHaveCount(3);
  for (const pending of [false, true]) {
    if (pending) {
      await page.evaluate(() => {
        localStorage.setItem(
          'ltw-table:askqueue:lighthouse:tess',
          JSON.stringify([{ id: '123abc123', kind: 'skill', skill: 'investigation' }]),
        );
      });
      await page.reload();
      await expect(page.locator('.hand-notice')).toContainText('Анализ');
    }
    for (const height of [800, 801, 900]) {
      await page.setViewportSize({ width: 1440, height });
      await expect.poll(() => free(controls)).toBe(3);
    }
  }
  // The vial opens the hit points: the damage typed there comes off.
  const now = page.locator('.hp-now');
  const whole = Number(await now.innerText());
  await page.locator('.vial.hp-open').click();
  await page.keyboard.type('5');
  await page.locator('.sheet-slot [data-p="hp-apply"]').first().click();
  await expect(now).toHaveText(String(whole - 5));
});

test('nothing lies over the head of a hero’s sheet on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#player-lighthouse-tess');
  // The portrait, the initiative and the vial.
  const controls = page.locator('.p-head button');
  await expect(controls).toHaveCount(3);
  await expect.poll(() => free(controls)).toBe(3);
});
