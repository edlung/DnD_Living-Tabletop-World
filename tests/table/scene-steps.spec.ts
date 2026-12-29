import { expect, test, type Page } from '@playwright/test';

import { leafTo, playHere, sceneName, toPage } from './evening-steps.ts';
import { atLeast, begin, openBook, press, seen, still } from './the-book.ts';

/**
 * A scene is played step by step (ADR 0110): numbered steps in the order of play over the pages of
 * the scene; someone comes in with words to say and answers to give; a step's number marks it
 * played, the next one is ringed, the book opens there again after a reload, and the scene's end
 * leads to the next scene.
 */
/** The numbers of the scene's steps, page after page. */
async function numbers(page: Page): Promise<string[]> {
  const all: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    all.push(...(await page.locator('.spread > .leaf.l .st .tick').allInnerTexts()));
    const name = await page.locator('.st').first().getAttribute('data-k');
    const spread = name?.split('-')[1];
    await press(page, '.turn.next');
    const now = await page.locator('.st').first().getAttribute('data-k');
    if (now?.split('-')[1] !== spread) break;
  }
  await press(page, '.turn.back');
  return all;
}
const tick = (page: Page, n: number) => page.locator(`.spread > .leaf.l .st .tick[data-n="${n}"]`);

test('a scene is played step by step, and the book remembers the step the table is on', async ({
  page,
}) => {
  // Some forty leaves are turned, each in its own time.
  atLeast(120_000);
  const errors = await openBook(page);
  await toPage(page, 1, 'opening');
  // The opening's own script: Shpul's talk with its answers, and the step that leads on.
  await leafTo(page, '.st.k-talk');
  await page.locator('.st.k-talk .open').click();
  await expect(page.locator('.st.k-talk .asks')).toContainText('Спросят: кто ты такой');
  await expect(page.locator('.leaf.r .qa')).toContainText('Почтовый лис, курьер');
  await expect(page.locator('.leaf.r')).toContainText('О пустой кассете для записей Шпуль сегодня');
  await leafTo(page, '.st.k-end');

  await toPage(page, 1, 2);
  await expect(sceneName(page)).toHaveText('Три одинаковых звона');
  expect(await numbers(page)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);

  await toPage(page, 1, 2);
  await expect(page.locator('.st .aloud').first()).toBeVisible();
  const baker = page.locator('.spread > .leaf.l .st', { hasText: 'Пекарь' }).filter({
    has: page.locator('.tick[data-n="3"]'),
  });
  await leafTo(page, '.tick[data-n="3"]');
  await expect(baker).toHaveClass(/\bmaybe\b/);
  await expect(baker.locator('em')).toContainText('Если с ним заговорят');
  await expect(baker.locator('.say')).toContainText('Я третий раз выношу последний пирог');
  await baker.locator('.open').click();
  await expect(page.locator('.leaf.r')).toContainText('повтор он помнит и совсем ему не рад');

  // Five steps played: each number is an ink mark, the sixth is the one the table is on.
  for (const n of [0, 1, 2, 3, 4]) {
    await toPage(page, 1, 2);
    await leafTo(page, `.tick[data-n="${n}"]`);
    await tick(page, n).click();
    await still(page);
  }
  await expect(page.locator('.st.on .tick')).toHaveAttribute('data-n', '5');

  await page.reload();
  await expect(page.locator('.st.on .tick')).toHaveAttribute('data-n', '5');
  await expect(page.locator('.st.on')).toBeInViewport();

  // The marks stay, and a press on a played step's mark gives it back.
  await toPage(page, 1, 2);
  await leafTo(page, '.tick[data-n="1"]');
  await expect(tick(page, 1)).toHaveAttribute('aria-pressed', 'true');
  await tick(page, 1).click();
  await expect(tick(page, 1)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.st.on .tick')).toHaveAttribute('data-n', '1');

  // The scene's end turns to the next scene.
  await leafTo(page, '.st.k-end');
  await page.locator('.st.k-end .open').click();
  await expect(seen(page, '.onward').first()).toContainText('Пристань и маленький выбор');
  await press(page, '.onward');
  await expect(sceneName(page)).toHaveText('Пристань и маленький выбор');
  expect(errors).toEqual([]);
});

test('a scene led by «Дальше» opens again at its own step', async ({ page }) => {
  await openBook(page);
  await begin(page);
  await toPage(page, 1, 2);
  await playHere(page);
  // Past the steps that wait for the table to come to them, up to the check.
  for (let i = 0; i < 12; i += 1) {
    if ((await page.locator('.st.on').getAttribute('class'))?.includes('k-roll')) break;
    await press(page, '.onward');
  }
  await expect(page.locator('.st.on')).toHaveClass(/k-roll/);
  const step = await page.locator('.st.on .tick').getAttribute('data-n');
  await page.reload();
  await expect(page.locator('.st.on .tick')).toHaveAttribute('data-n', step ?? '');
  await page.locator('.st.on .tick').click();
  // The next step may lie overleaf: the mark turns the page to it.
  await still(page);
  await expect(page.locator('.st.on .tick')).toHaveAttribute('data-n', String(Number(step) + 1));
});
