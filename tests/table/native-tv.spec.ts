import { expect, test, type Page } from '@playwright/test';

import { openBook, press, tab } from './the-book.ts';

/**
 * LTW DM shows the book's table on the iPad's external screen in a web view of its own; the shell
 * carries the table's messages both ways. A stand-in for the shell's `ltwNative` records what the
 * book posts, and the TV's page is handed what the shell would pass.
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
/** The kinds of the views that went to the shell's screen. */
const views = async (page: Page): Promise<(string | undefined)[]> =>
  (await posted(page))
    .filter((m) => m.type === 'table-state')
    .map((m) => JSON.parse(m.data ?? '{}') as { type: string; state?: { view: { kind: string } } })
    .filter((m) => m.type === 'state')
    .map((m) => m.state?.view.kind);

test('the book tells LTW DM its book and sends what the table shows through the shell', async ({
  page,
}) => {
  await asShell(page, 'dm');
  await openBook(page);
  await expect
    .poll(async () => (await posted(page)).filter((m) => m.type === 'table-tv'))
    .toEqual([{ type: 'table-tv', book: 'lighthouse' }]);
  await tab(page, 'world');
  await press(page, '.pin');
  await press(page, '.toTable');
  await expect.poll(() => views(page)).toContain('scene');
});

test('the TV in LTW DM shows what the shell hands it, with nothing to press', async ({ page }) => {
  await asShell(page, 'tv');
  await page.goto('/#tv-lighthouse');
  const words = page.locator('.tv-words');
  await expect(words.locator('h1')).toHaveText('Маяк Между Ветрами');
  await expect(page.locator('.tv button, .tv a')).toHaveCount(0);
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
  await expect(words).toContainText('Фонарная Гавань');
  await expect(page.locator('.tv')).toHaveAttribute('data-view', 'scene');
});

test('the TV window before a book is chosen is a quiet screen', async ({ page }) => {
  await page.goto('/display');
  await expect(page.locator('.tv-idle')).toContainText('Стол появится, когда мастер откроет книгу');
  await expect(page.locator('a, button')).toHaveCount(0);
});
