import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1680 (ADR 0107): the DM gives a hero another class on the hero's page. The page,
 * «Кто играет» and the hero's QR code follow; a phone that opens the code has the class's card;
 * the book's own class gives the hero back.
 */
test('the DM makes Finn a Bard, and the phone that opens his code has a Bard’s card', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const finn = () => page.locator('.hero-page', { hasText: 'Финн' }).first();
  await expect(finn().locator('.eyebrow').first()).toHaveText('Воин, 3 уровень · Чемпион');

  await finn().getByRole('button', { name: 'Класс героя: изменить' }).click();
  const slip = page.getByRole('dialog', { name: 'Класс героя' });
  await expect(slip.locator('.class-tile')).toHaveCount(12);
  await expect(slip.locator('.class-tile[aria-pressed="true"]')).toContainText('Воин');
  await expect(slip.locator('.class-tile[aria-pressed="true"]')).toContainText('из книги');
  await slip.getByRole('button', { name: /^Бард/ }).click();
  await expect(slip).toHaveCount(0);

  await expect(finn().locator('.eyebrow').first()).toHaveText('Бард, 3 уровень · Коллегия знаний');
  const link = (await finn().locator('svg.qr').getAttribute('data-link')) ?? '';
  expect(link).toMatch(/\.bard-[a-z-]+(~|$)/);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await expect(phone.locator('.hero-name-plate')).toContainText('Бард, 3 уровень');
  await expect(phone.locator('[data-feature="bardic-inspiration"]')).toBeVisible();
  await expect(phone.locator('.spell-book [data-spell="vicious-mockery"]')).toBeVisible();
  await context.close();

  // The book's own class takes the choice off.
  await finn().getByRole('button', { name: 'Класс героя: изменить' }).click();
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Воин/ })
    .click();
  await expect(finn().locator('.eyebrow').first()).toHaveText('Воин, 3 уровень · Чемпион');
  expect((await finn().locator('svg.qr').getAttribute('data-link')) ?? '').not.toContain('.bard-');
});

test('a class chosen on the DM’s device opens the same device’s player screen with it', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const tess = page.locator('.hero-page', { hasText: 'Тэс' }).first();
  await tess.getByRole('button', { name: 'Класс героя: изменить' }).click();
  await page
    .getByRole('dialog', { name: 'Класс героя' })
    .getByRole('button', { name: /^Колдун/ })
    .click();
  await page.goto('/#player-lighthouse-tess');
  await expect(page.locator('.hero-name-plate')).toContainText('Колдун, 3 уровень');
  await expect(page.locator('[data-feature="pact-magic"]')).toBeVisible();
  await expect(page.locator('.spell-book [data-spell="eldritch-blast"]')).toBeVisible();
});
