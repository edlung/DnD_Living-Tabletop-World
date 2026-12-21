import { expect, test } from '@playwright/test';

/**
 * The playtest of 2026-12-09, finding 8: on a tablet held wide the DM's book fits the screen —
 * the document does not scroll, the bookmarks end above the screen's bottom with their names
 * whole, and the dice tray keeps one row.
 */
const tablets = [
  { width: 1280, height: 800 },
  { width: 1194, height: 834 },
  { width: 1024, height: 768 },
  { width: 901, height: 700 },
];

for (const size of tablets) {
  test(`the book fits a ${String(size.width)} × ${String(size.height)} screen`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/#dm-lighthouse');
    await expect(page.locator('.dm .spread')).toBeVisible();
    await expect(page.locator('.bookmark')).toHaveCount(13);
    await page
      .locator('.bookmark img')
      .evaluateAll((images) =>
        Promise.all(images.map((img) => (img as HTMLImageElement).decode())),
      );

    const frame = await page.evaluate(() => {
      const tray = document.querySelector('.tray') as HTMLElement;
      const marks = [...document.querySelectorAll<HTMLElement>('.bookmark')];
      const rows = new Set(
        [...tray.children]
          .filter((part) => (part as HTMLElement).offsetParent !== null)
          .map((part) => {
            const box = part.getBoundingClientRect();
            return Math.round((box.top + box.bottom) / 2 / 12);
          }),
      );
      return {
        height: document.documentElement.scrollHeight,
        width: document.documentElement.scrollWidth,
        last: marks.at(-1)?.getBoundingClientRect().bottom ?? 0,
        cut: marks.filter((mark) => {
          const name = mark.querySelector('span');
          return name && name.getBoundingClientRect().bottom > mark.getBoundingClientRect().bottom;
        }).length,
        small: marks.filter((mark) => mark.getBoundingClientRect().height < 36).length,
        rows: rows.size,
        over: tray.scrollWidth - tray.clientWidth,
      };
    });
    expect(frame.height).toBe(size.height);
    expect(frame.width).toBe(size.width);
    expect(frame.last).toBeLessThanOrEqual(size.height);
    expect(frame.cut).toBe(0);
    expect(frame.small).toBe(0);
    expect(frame.rows).toBe(1);
    expect(frame.over).toBeLessThanOrEqual(0);

    // The scene's page keeps the room the second row took.
    const body = await page.locator('.page.left .page-body').boundingBox();
    expect(body?.height ?? 0).toBeGreaterThan(size.height * 0.6);
  });
}

test('the dice tray leaves the three HP controls clickable with and without a request', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#player-lighthouse-tess');
  const controls = page.locator('.vitals .hp button');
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
      await expect
        .poll(() =>
          controls.evaluateAll(
            (buttons) =>
              buttons.filter((b) => {
                const r = b.getBoundingClientRect();
                return [0.2, 0.5, 0.8].every((y) =>
                  [0.2, 0.5, 0.8].every((x) =>
                    b.contains(
                      document.elementFromPoint(r.left + x * r.width, r.top + y * r.height),
                    ),
                  ),
                );
              }).length,
          ),
        )
        .toBe(3);
    }
  }
});
