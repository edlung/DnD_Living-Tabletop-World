import { expect, test, type Page } from '@playwright/test';

/**
 * The book that explains itself (docs/GRIMOIRE_PLAN.md, step 3): what is done before the first word,
 * the one way forward through an evening, taking a picture back, the notes in the margin.
 */
const seen = (page: Page, selector: string) => page.locator(selector).filter({ visible: true });
const still = async (page: Page): Promise<void> => {
  await expect(page.locator('.turning')).toHaveCount(0);
};

test('the gathering: the heroes’ cards on the TV, a phone sits down, one seal begins', async ({
  page,
  context,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await expect(page.locator('.gather > li')).toHaveCount(3);
  const [tv] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Открыть на телевизоре' }).click(),
  ]);
  // The table is laid with a card for everyone who plays, before the first word.
  await expect(tv.locator('.t-seats li')).toHaveCount(4, { timeout: 15_000 });
  await expect(tv.locator('.t-seats li.is-here')).toHaveCount(0);
  await expect(page.getByText('Вечер не начат')).toBeVisible();

  const card = tv.locator('.t-seats li').first();
  const link = (await card.locator('svg.qr').getAttribute('data-link')) ?? '';
  // A book of this site is opened by its name: the code stays short enough for a sofa.
  expect(link).toContain('#player-lighthouse-');
  expect(link.length).toBeLessThan(140);
  const phones = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phones.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.p-seat')).toHaveText('за столом', { timeout: 30_000 });
  await expect(card).toHaveClass(/is-here/, { timeout: 15_000 });
  await expect(page.locator('.gather-phones li.is-here')).toHaveCount(1);
  // The first minute on the phone is said once.
  await phone.getByRole('button', { name: 'Понятно' }).click();
  await phone.reload();
  await expect(phone.locator('.player')).toBeVisible();
  await expect(phone.locator('.p-welcome')).toHaveCount(0);

  await page.getByRole('button', { name: 'Начать вечер' }).click();
  await expect(page.locator('.story .st').first()).toBeVisible();
  await expect(tv.locator('.tv-words')).toContainText('Вечер первый');
  await still(page);
  await expect(page.getByText(/Вечер идёт/)).toBeVisible();
  await expect(seen(page, '.glance').first()).toContainText('На столе');
  await phones.close();
});

test('one way forward: «Дальше» and Enter, a picture taken back, notes in the margin', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.getByRole('button', { name: 'Сначала почитать самому' }).click();
  await still(page);
  await expect(page.locator('.story .st').first()).toBeVisible();

  // A picture laid on the table by mistake leaves it by the same seal, and the one before is back.
  const glance = seen(page, '.glance').first();
  await expect(glance).toContainText('Обложка');
  await seen(page, '.toTable').first().click();
  await expect(glance).toContainText('Вечер первый');
  await expect(seen(page, '.toTable').first()).toContainText('Убрать');
  await seen(page, '.toTable').first().click();
  await expect(glance).toContainText('Обложка');

  // A note of the former master goes once it was read; the next one waits for another page.
  await expect(page.locator('.marg')).toHaveCount(1);
  const before = await page.locator('.marg p').textContent();
  await page.locator('.marg').getByRole('button', { name: 'Понятно' }).click();
  await expect(page.locator('.marg')).toHaveCount(0);
  await seen(page, '.turn.next').first().click();
  await still(page);
  await expect(page.locator('.marg p')).not.toHaveText(before ?? '');
  await seen(page, '.turn.back').first().click();
  await still(page);

  // The whole evening is led by one control: from the first step to the evening's end.
  const leaf = page.locator('.spread > .leaf.l');
  let presses = 0;
  while (presses < 90 && (await seen(page, '.onward').count())) {
    // The way on keeps its place: a step on the same page changes only which one is open.
    const was = await leaf.innerHTML();
    if (presses % 2) await page.keyboard.press('Enter');
    else await seen(page, '.onward').first().click();
    await expect.poll(() => leaf.innerHTML()).not.toBe(was);
    await still(page);
    presses += 1;
    if (await page.getByRole('heading', { name: 'Конец вечера' }).isVisible()) break;
  }
  await expect(page.getByRole('heading', { name: 'Конец вечера' })).toBeVisible();
  expect(presses).toBeGreaterThan(8);

  // The master's own words stay with their page.
  await page.locator('[data-note]').fill('Спросить у стола, кто взял фонарь');
  await page.locator('[data-note]').blur();
  await page.reload();
  await expect(page.locator('[data-note]')).toHaveValue('Спросить у стола, кто взял фонарь');
  await page.keyboard.press('?');
  await expect(page.getByRole('heading', { name: 'Памятка' })).toBeVisible();
  await still(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('.story .st').first()).toBeVisible();
});
