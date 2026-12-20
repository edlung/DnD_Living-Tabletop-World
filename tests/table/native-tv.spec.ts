import { expect, test, type Page } from '@playwright/test';

/**
 * Offline Stage 1230: LTW DM shows the book's TV screen on the iPad's external screen in a web view
 * of its own; the shell carries the table's messages both ways. Here a stand-in for the shell's
 * `ltwNative` records what the book posts, and the TV page is handed what the shell would pass.
 */
async function asShell(page: Page, app: 'dm' | 'tv'): Promise<void> {
  await page.addInitScript((name) => {
    const posts: unknown[] = [];
    Object.defineProperty(window, '__posts', { value: posts });
    Object.defineProperty(window, 'ltwNative', {
      value: Object.freeze({
        version: 1,
        platform: 'ios',
        app: name,
        features: Object.freeze(['awake', 'table-tv']),
        post: (message: unknown) => {
          posts.push(message);
        },
      }),
    });
  }, app);
}

const posted = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __posts: { type: string; book?: string; data?: string }[] }).__posts,
  );

test('the book tells LTW DM its book and sends what the TV shows through the shell', async ({
  page,
}) => {
  await asShell(page, 'dm');
  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.dm .spread')).toBeVisible();
  await expect
    .poll(async () => (await posted(page)).filter((m) => m.type === 'table-tv'))
    .toEqual([{ type: 'table-tv', book: 'lighthouse' }]);
  await page.locator('.bookmark[data-part="world"]').click();
  await page.locator('[data-act="cast"]').first().click();
  await expect
    .poll(async () =>
      (await posted(page))
        .filter((m) => m.type === 'table-state')
        .map(
          (m) => JSON.parse(m.data ?? '{}') as { type: string; state?: { view: { kind: string } } },
        )
        .some((m) => m.type === 'state' && m.state?.view.kind !== 'cover'),
    )
    .toBe(true);
});

test('the TV in LTW DM shows what the shell hands it, with nothing to press', async ({ page }) => {
  await asShell(page, 'tv');
  await page.goto('/#tv-lighthouse');
  await expect(page.locator('.tv .tv-stage > *')).toBeVisible();
  await expect(page.locator('.tv-chrome, .tv-hint')).toHaveCount(0);
  const state = {
    ltw: 'offline-table',
    type: 'state',
    state: {
      campaign: 'lighthouse',
      view: { kind: 'scene', place: 'harbor' },
      call: null,
      seq: 99,
    },
  };
  await page.evaluate((data) => {
    window.dispatchEvent(new CustomEvent('ltw-native', { detail: { type: 'table', data } }));
  }, JSON.stringify(state));
  await expect(page.locator('.tv')).toContainText('Фонарная Гавань');
});

test('the TV window before a book is chosen is a quiet screen', async ({ page }) => {
  await page.goto('/display');
  await expect(page.locator('.tv-idle')).toContainText('Стол без сети');
  await expect(page.locator('.shelf-book')).toHaveCount(0);
});
