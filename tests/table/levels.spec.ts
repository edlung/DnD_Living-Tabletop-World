import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1310: the table levels up. The DM raises the heroes' level on the book's front page;
 * the heroes' pages and their QR codes follow (`.5` after the code); a phone opening that code gets
 * the hero at level 5, with the hit points and slots of the SRD tables, and — when it hears no book
 * of the DM's (offline Stage 1490: a book it hears leads the level) — can set it itself.
 */
test('the DM levels the table up and the hero card follows', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  const step = page.getByRole('group', { name: 'Уровень героев' });
  await expect(step.locator('b')).toHaveText('3');
  await expect(step.getByRole('button', { name: 'Уровень ниже' })).toBeDisabled();
  await step.getByRole('button', { name: 'Уровень выше' }).click();
  await step.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(page.getByRole('group', { name: 'Уровень героев' }).locator('b')).toHaveText('5');

  await page.locator('.bookmark[data-part="heroes"]').click();
  await expect(page.locator('.hero-page .eyebrow').first()).toContainText('5 уровень');
  const link = await page.locator('.hero-page [data-link]').first().getAttribute('data-link');
  expect(link).toMatch(/#hero-[A-Za-z0-9_-]+\.5(~[A-Za-z0-9_-]{22})?$/);

  // A phone opening the code: the `#hero-` route takes the level from the code alone.
  const phone = await page.context().newPage();
  // Without the table's room: a phone with no link to the DM's book.
  const fragment = (link ?? '').slice((link ?? '').indexOf('#')).replace(/~.*$/, '');
  await phone.goto(`/${fragment}`);
  await expect(phone.locator('.player-level b')).toHaveText('5');
  // Finn: a fighter (d10) with Constitution 16 gains 9 hit points a level: 31 → 49.
  await expect(phone.locator('.vital.hp small')).toHaveText('из 49');
  await expect(phone.getByRole('button', { name: 'Уровень ниже' })).toBeDisabled();
  await phone.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(phone.locator('.player-level b')).toHaveText('6');
  await expect(phone.locator('.vital.hp small')).toHaveText('из 58');
  await expect(phone.locator('.hp-now')).toHaveText('58');
  await phone.close();
});

test('an old level five code follows a DM correction to the printed level, including after a reload', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  const step = page.getByRole('group', { name: 'Уровень героев' });
  const up = step.getByRole('button', { name: 'Уровень выше' });
  const down = step.getByRole('button', { name: 'Уровень ниже' });
  await up.click();
  await up.click();
  await expect(step.locator('b')).toHaveText('5');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  expect(link).toMatch(/\.5~[A-Za-z0-9_-]{22}$/);
  await page.locator('.bookmark[data-part="start"]').click();
  await down.click();
  await down.click();
  await expect(step.locator('b')).toHaveText('3');
  await expect(down).toBeDisabled();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const phone = await context.newPage();
    await phone.goto('/' + link.slice(link.indexOf('#')));
    await expect(phone.locator('.player-level b')).toHaveText('3', { timeout: 15000 });
    await phone.reload();
    await expect(phone.locator('.player-level b')).toHaveText('3');
    await expect(phone.locator('.level-led')).toHaveText('ведёт мастер');
  } finally {
    await context.close();
  }
});
