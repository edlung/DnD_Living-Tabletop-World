import { expect, test } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';

/**
 * Offline Stage 1580: damage to several figures at once in the fight («По области»), taken back
 * by one «Отменить»; and a rest the DM calls for the whole table, which each phone answers on its
 * own card.
 */
test('one burst hurts several figures, a saved one by half, and one step takes it back', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).first().click();
  await page
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
  const hpOf = async (name: string) => {
    await page.locator(`.faces .face[aria-label^="${name}"]`).click();
    return (await page.locator('.slip').innerText()).replace(/\s+/g, ' ');
  };
  // The foes' hit points are the pack's count for the party (offline Stage 1640): read, not known.
  const full = Number(/(\d+)\/\1/.exec(await hpOf('Смотритель причала'))?.[1]);
  expect(full).toBeGreaterThan(20);
  const of = (left: number) => `${String(left)}/${String(full)}`;

  await page.getByRole('button', { name: 'По области' }).click();
  const slip = page.locator('.slip');
  await expect(slip.getByRole('heading', { name: 'Урон по области' })).toBeVisible();
  const next = slip.getByRole('button', { name: 'Дальше: урон' });
  await expect(next).toBeDisabled();
  const keeper = slip.locator('.area-pick', { hasText: 'Смотритель причала' });
  const helper = slip.locator('.area-pick', { hasText: 'Помощник смотрителя' });
  await keeper.click();
  await expect(keeper).toHaveAccessibleName('Смотритель причала: весь урон');
  await helper.click();
  await helper.click();
  await expect(helper).toHaveAccessibleName('Помощник смотрителя: половина');
  await next.click();
  await expect(slip).toContainText('Задето: 2, из них половину получат: 1.');
  const apply = slip.getByRole('button', { name: 'Нанести' });
  await expect(apply).toBeDisabled();
  await slip.locator('[data-act="fight-area-key"][data-key="7"]').click();
  await expect(slip.locator('.keypad-value')).toHaveText('7');
  await apply.click();

  expect(await hpOf('Смотритель причала')).toContain(of(full - 7));
  expect(await hpOf('Помощник смотрителя')).toContain(of(full - 3));
  // The whole burst is one step back.
  await page.getByRole('button', { name: 'Отменить последнее действие' }).click();
  expect(await hpOf('Смотритель причала')).toContain(of(full));
  expect(await hpOf('Помощник смотрителя')).toContain(of(full));
});

test('the DM calls a rest for the table and a phone answers on its own card', async ({
  page,
  browser,
}) => {
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await phone.goto(`/${link.slice(link.indexOf('#'))}`);
  await waitForLinkedPhone(phone);

  // «Объявить отдых» stands where the book speaks of rest: «Как вести игру».
  await page.locator('.bookmarks [data-act="contents"]').click();
  await page.locator('.toc.parts button', { hasText: 'Как вести игру' }).click();
  await page.locator('.dm .rest-all').click();
  const slip = page.getByRole('dialog', { name: 'Объявить отдых' });
  await slip.getByRole('button', { name: 'Долгий (ночь)' }).click();
  await slip.getByRole('button', { name: 'Объявить', exact: true }).click();
  await expect(slip.locator('.hand-said')).toContainText('Телефонов на связи: 1', {
    timeout: 10_000,
  });

  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер объявил долгий отдых.', { timeout: 10_000 });
  await notice.getByRole('button', { name: 'Отдохнуть' }).click();
  await expect(notice).toBeHidden();
  await expect(phone.locator('.sheet-slot')).toContainText('Долгий отдых');
  await context.close();
});
