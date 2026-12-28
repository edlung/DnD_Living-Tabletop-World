import { expect, test, type Page } from '@playwright/test';

/**
 * One evening through the three screens (docs/GRIMOIRE_PLAN.md): the master's book, the table on the
 * TV and a hero's sheet on a phone.
 */
const seen = (page: Page, selector: string) => page.locator(selector).filter({ visible: true });

const tab = async (page: Page, name: string): Promise<void> => {
  await seen(page, `.tabs [data-tab="${name}"]`).first().click();
};
const tool = async (page: Page, name: string): Promise<void> => {
  await seen(page, `[data-act="g-tool"][data-tool="${name}"]`).first().click();
};

test('an evening in the grimoire: a step, the table, a check from a phone', async ({
  page,
  context,
  browser,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#dm-lighthouse');
  await expect(page.getByRole('heading', { name: 'Сбор' })).toBeVisible();
  const tv = await context.newPage();
  tv.on('pageerror', (error) => errors.push(error.message));
  await tv.goto('/#tv-lighthouse');
  await expect(tv.locator('.world canvas').first()).toBeAttached();

  // One seal begins the evening: its name lies on the table, the first scene in the book.
  await seen(page, '[data-act="g-begin"]').click();
  await expect(page.locator('.story .st').first()).toBeVisible();
  await expect(tv.locator('.tv-words')).toContainText('Вечер первый');
  // «Дальше» leads through what is read aloud, over the page's edge, to the first who comes in.
  for (let i = 0; i < 9; i += 1) {
    if ((await page.locator('.spread > .leaf.r .plate figcaption').textContent()) === 'Шпуль')
      break;
    await seen(page, '.onward').first().click();
    await expect(page.locator('.turning')).toHaveCount(0);
  }
  // Someone comes in: the table sees who, and the page with the words for them stays open under the
  // master's eyes. «Дальше» marks the step, not the picture: its words are still to be said.
  await expect(page.locator('.plate figcaption')).toHaveText('Шпуль');
  await seen(page, '.toTable').first().click();
  await expect(tv.locator('.tv-words')).toContainText('Шпуль');
  await expect(page.locator('.st.on.here .tick')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.plate.now figcaption')).toHaveText('Шпуль');

  // A hero goes to a player's phone by the code on the hero's page.
  await tab(page, 'heroes');
  const link = (await page.locator('.qr-open svg.qr').getAttribute('data-link')) ?? '';
  expect(link).toContain('#hero-');
  const phones = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phones.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'ok', { timeout: 30_000 });
  const name = (await phone.locator('.player h1').first().textContent()) ?? '';

  // The check: asked in the book, thrown on the phone, the number in the book, no difficulty on the TV.
  await tool(page, 'check');
  await page.locator('[data-act="g-who"]').first().click();
  await seen(page, '[data-act="g-ask"]').click();
  // Who threw what is read from the sofa for a few seconds: watched for from before the throw.
  await tv.setViewportSize({ width: 1920, height: 1080 });
  const caption = tv
    .waitForFunction(
      () => {
        const said = document.querySelector('.slip.num p');
        return said && { words: said.textContent, size: getComputedStyle(said).fontSize };
      },
      undefined,
      { timeout: 40_000 },
    )
    .then((handle) => handle.jsonValue());
  await phone.locator('.hand-notice .is-main').click({ timeout: 15_000 });
  const line = page.locator('.rolls li', { hasText: name.split(' ')[0] ?? name });
  await expect(line.locator('strong')).toHaveText(/\d/, { timeout: 15_000 });
  // The caption grows with the screen.
  const said = await caption;
  expect(said && said.words).toContain(name.split(' ')[0] ?? name);
  expect(said && said.size).toBe('30.24px');
  await expect(tv.locator('body')).not.toContainText(/Сл\s?\d|сложност/i);
  expect(errors).toEqual([]);
  await phones.close();
});

test('a fight goes on after the book was closed', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await tool(page, 'fight');
  await seen(page, '[data-act="g-war"]').first().click();
  await expect(page.locator('.bk .tents li').first()).toBeVisible();
  const first = await page.locator('.bk .tents .now').textContent();
  await seen(page, '[data-act="fight-next"]').first().click();
  await expect(page.locator('.bk .tents .now')).not.toHaveText(first ?? '');

  // Closed and opened again, the book is at the same turn of the same fight.
  const turn = await page.locator('.bk .tents .now').textContent();
  await page.reload();
  await expect(page.locator('.bk .tents .now')).toHaveText(turn ?? '');
});

test('a player leads the own figure from the phone, and the shelf opens a book at its title', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Книги' })).toBeVisible();
  await page
    .getByRole('link', { name: /Маяк Между Ветрами/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Маяк Между Ветрами' })).toBeVisible();
  await page.getByRole('button', { name: 'Вести вечер' }).click();
  await expect(page.getByRole('heading', { name: 'Сбор' })).toBeVisible();

  await tab(page, 'heroes');
  const link = (await page.locator('.qr-open svg.qr').getAttribute('data-link')) ?? '';
  const phones = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phones.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'ok', { timeout: 30_000 });
  const name =
    ((await phone.locator('.player h1').first().textContent()) ?? '').split(' ')[0] ?? '';

  await tool(page, 'fight');
  await seen(page, '[data-act="g-war"]').first().click();
  const now = page.locator('.bk .tents .now b');
  await expect(now).toBeVisible();
  for (let i = 0; i < 12 && (await now.textContent()) !== name; i += 1) {
    const was = await page.locator('.bk .tents .now').getAttribute('data-k');
    await seen(page, '[data-act="fight-next"]').first().click();
    await expect(page.locator('.bk .tents .now')).not.toHaveAttribute('data-k', was ?? '');
  }
  // The hero's turn opens the board on the phone; a touched square, then the figure goes there.
  const step = phone.locator('.f-step').first();
  await expect(step).toBeVisible({ timeout: 15_000 });
  const [x, y] = [await step.getAttribute('data-x'), await step.getAttribute('data-y')];
  await step.click();
  await phone.getByRole('button', { name: 'Поставить' }).click();
  const width = Number(
    await phone
      .locator('.f-board')
      .evaluate((board) => (board as HTMLElement).style.getPropertyValue('--w')),
  );
  const token = page.locator(`.bk .token[aria-label^="${name}"]`);
  await expect(token).toHaveAttribute(
    'style',
    new RegExp(`left:\\s*${(((Number(x) + 0.5) / width) * 100).toFixed(2)}%`),
    { timeout: 15_000 },
  );
  expect(y).not.toBeNull();
  await phones.close();
});
