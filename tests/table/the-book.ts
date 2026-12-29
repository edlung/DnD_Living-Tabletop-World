import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';

/**
 * How the journeys turn the Master's Book: what a master presses, by the acts the page itself
 * carries (`data-act`, `data-tab`, `data-tool`), so that a new dress or another word breaks none.
 */
export const seen = (page: Page, selector: string) =>
  page.locator(selector).filter({ visible: true });

/**
 * The page has stopped turning. Asked often: a leaf is down after 0.85 s, just past the third look of an
 * ordinary `expect`, and its next look a second later made the longest journeys run out of their time.
 */
export const still = (page: Page): Promise<void> =>
  expect.poll(() => page.locator('.turning, #app[aria-busy]').count(), { intervals: [50] }).toBe(0);

/**
 * A long journey asks for at least so much time. A plain `test.setTimeout` also takes time away: the
 * iPad's WebKit on a hosted runner has six minutes for a journey, and one that set itself two ran out
 * of them (2026-12-29).
 */
export const atLeast = (ms: number): void => {
  test.setTimeout(Math.max(test.info().timeout, ms));
};

/** Presses the first such thing in view and waits for the page to lie still. */
export async function press(page: Page, selector: string): Promise<void> {
  await seen(page, selector).first().click();
  await still(page);
}

/** A bookmark at the book's edge: gather, story, contents, world, people, heroes, journal, table, rules. */
export const tab = (page: Page, name: string): Promise<void> =>
  press(page, `.tabs [data-tab="${name}"]`);

/** A seal at the foot of the right page: check, fight, rest, give, dice. */
export const tool = (page: Page, name: string): Promise<void> =>
  press(page, `[data-act="g-tool"][data-tool="${name}"]`);

/** Opens a book for the master; what the page threw is gathered in the list that comes back. */
export async function openBook(page: Page, id = 'lighthouse'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => {
    // WebKit's word for a request that a reload cut short; the book catches it (`remote/relay.ts`).
    if (!/\/relay\/\S+ due to access control checks/.test(error.message))
      errors.push(error.message);
  });
  await page.goto(`/#dm-${id}`);
  await expect(page.locator('.bk')).toBeVisible();
  await still(page);
  return errors;
}

/** The evening begins with its first chapter. */
export async function begin(page: Page): Promise<void> {
  await press(page, '[data-act="g-begin"]');
  await expect(page.locator('.story .st').first()).toBeVisible();
}

/** The next fight of the chapter, laid out and begun: the turns stand in a row over both pages. */
export async function fight(page: Page): Promise<void> {
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await expect(page.locator('.bk .tents li').first()).toBeVisible();
}

/** The address in the code on a hero's own page. */
export async function heroCode(page: Page, name?: string): Promise<string> {
  await tab(page, 'heroes');
  if (name) await press(page, `.leaf.l [data-act="g-hero"]:has-text("${name}")`);
  const link = await page.locator('.qr-open svg.qr').getAttribute('data-link');
  return (link ?? '').slice((link ?? '').indexOf('#'));
}

/** A player's phone: a device of its own that opened the address (`#…`) from a code. */
export async function phoneAt(
  browser: Browser,
  address: string,
  options: BrowserContextOptions = {},
): Promise<Page> {
  const phones = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  const phone = await phones.newPage();
  await phone.goto(`/${address}`);
  await expect(phone.locator('.player')).toBeVisible();
  return phone;
}
