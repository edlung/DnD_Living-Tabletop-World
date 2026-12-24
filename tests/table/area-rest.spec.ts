import { expect, test } from '@playwright/test';

import { codeOf, hitPoints, named, slip, startFight, typed } from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { openBook, phoneAt, press, tab, tool } from './the-book.ts';

/**
 * Offline Stage 1580: damage to several figures at once in the fight («Удар по области»), taken back
 * by one «Шаг назад»; and a rest the master calls for the whole table, which each phone answers on
 * its own sheet and which mends the heroes the book keeps itself.
 */
test('one burst hurts several figures, a saved one by half, and one step takes it back', async ({
  page,
}) => {
  const errors = await startFight(page);
  const hpOf = async (name: string) => {
    await named(page, name).click();
    return hitPoints(page).innerText();
  };
  // The foes' hit points are the pack's count for the party (offline Stage 1640): read, not known.
  const full = Number(/^(\d+)\/\1$/.exec(await hpOf('Смотритель причала'))?.[1]);
  expect(full).toBeGreaterThan(20);
  const of = (left: number) => `${String(left)}/${String(full)}`;

  await press(page, '[data-act="fight-area"]');
  await expect(slip(page).getByRole('heading', { name: 'Урон по области' })).toBeVisible();
  const next = slip(page).locator('[data-act="fight-area-step"][data-step="how"]');
  await expect(next).toBeDisabled();
  const keeper = slip(page).locator('.area-pick', { hasText: 'Смотритель причала' });
  const helper = slip(page).locator('.area-pick', { hasText: 'Помощник смотрителя' });
  await keeper.click();
  await expect(keeper).toHaveAccessibleName('Смотритель причала: весь урон');
  await helper.click();
  await helper.click();
  await expect(helper).toHaveAccessibleName('Помощник смотрителя: половина');
  await next.click();
  await expect(slip(page)).toContainText('Задето: 2, из них половину получат: 1.');
  const apply = slip(page).locator('[data-act="fight-area-apply"]');
  await expect(apply).toBeDisabled();
  await slip(page).locator('[data-act="fight-area-key"][data-key="7"]').click();
  await expect(slip(page).locator('.keypad-value')).toHaveText('7');
  await apply.click();

  expect(await hpOf('Смотритель причала')).toBe(of(full - 7));
  expect(await hpOf('Помощник смотрителя')).toBe(of(full - 3));
  // The whole burst is one step back.
  await press(page, '[data-act="fight-undo"]');
  expect(await hpOf('Смотритель причала')).toBe(of(full));
  expect(await hpOf('Помощник смотрителя')).toBe(of(full));
  expect(errors).toEqual([]);
});

test('the master calls a rest for the table and a phone answers on its own sheet', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const phone = await phoneAt(browser, await codeOf(page, 'Финн'));
  await waitForLinkedPhone(phone);

  await tool(page, 'rest');
  await press(page, '[data-act="g-rest"][data-long="1"]');
  await expect(page.locator('.toasts')).toContainText('Телефонов на связи: 1', { timeout: 10_000 });

  const notice = phone.locator('.hand-notice');
  await expect(notice).toContainText('Мастер объявил долгий отдых.', { timeout: 10_000 });
  await notice.getByRole('button', { name: 'Отдохнуть' }).click();
  await expect(notice).toBeHidden();
  await expect(phone.locator('.sheet-slot')).toContainText('Долгий отдых');
  await phone.context().close();
});

test('a night’s rest mends a hero whose hit points the book keeps', async ({ page }) => {
  await startFight(page);
  await named(page, 'Финн').click();
  const full = await hitPoints(page).innerText();
  await typed(page, 'damage', '9');
  await expect(hitPoints(page)).not.toHaveText(full);
  await press(page, '[data-act="fight-end-ask"]');
  await press(page, '[data-act="fight-end"]');
  await press(page, '[data-act="fight-close"]');
  await tab(page, 'story');
  await tool(page, 'rest');
  await press(page, '[data-act="g-rest"][data-long="1"]');
  await expect(page.locator('.toasts')).toContainText('восстановлено');
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await named(page, 'Финн').click();
  await expect(hitPoints(page)).toHaveText(full);
});
