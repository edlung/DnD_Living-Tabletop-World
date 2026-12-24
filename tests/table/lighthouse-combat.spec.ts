import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';

import {
  codeOf,
  deeds,
  drag,
  endFight,
  named,
  next,
  phoneHp,
  slip,
  strike,
  typed,
} from './fight-hand.ts';
import { waitForLinkedPhone } from './linked-phone.ts';
import { fight, openBook, phoneAt, press, tab, tool } from './the-book.ts';

/**
 * A fight led by two hands, the master's book and the player's phone: whoever lies at 0 hit points
 * strikes nobody, a number accepted late still reaches its own fight and only once, and a die thrown
 * on the phone keeps its number, asks before it strikes too far and reaches where the book's does.
 */
/** A hero's phone at the table, the first fight laid out, the hero's slip open in the book. */
async function join(
  book: Page,
  browser: Browser,
  name = 'Финн',
  options: BrowserContextOptions = {},
): Promise<Page> {
  await openBook(book);
  const phone = await phoneAt(browser, await codeOf(book, name), options);
  await waitForLinkedPhone(phone);
  await fight(book);
  await named(book, name).click();
  await expect(slip(book).locator('.slip-hp.is-phone')).toBeVisible();
  await deeds(phone);
  return phone;
}
const phoneHits = (book: Page) => slip(book).locator('.slip-hp.is-phone b');
/** The hero's line of the table of blows. */
const taken = (book: Page, name: string) =>
  book.locator('.sum-table tbody tr').filter({ hasText: name }).locator('td').nth(2);

test('a player at zero cannot send an attack or damage and can recover', async ({
  page,
  browser,
}) => {
  const phone = await join(page, browser, 'Финн', { hasTouch: true });
  let publicRolls = 0;
  phone.on('request', (req) => {
    if (req.url().endsWith('/rolls')) publicRolls++;
  });
  const hp = Number(await phone.locator('.hp-now').innerText());
  await typed(page, 'damage', String(hp));
  await phone.getByRole('button', { name: `Принять −${String(hp)}` }).click();
  await expect(phoneHits(page)).toContainText(`0/${String(hp)}`);
  const attack = phone.locator('.weapon [data-d20]').first();
  const damage = phone.locator('.weapon .is-damage').first();
  await expect(attack).toBeDisabled();
  await expect(damage).toBeDisabled();
  await expect(phone.locator('.death-slot')).toBeVisible();
  await expect(phone.locator('.f-arms')).toHaveCount(0);
  await attack.scrollIntoViewIfNeeded();
  const box = await attack.boundingBox();
  if (!box) throw new Error('The weapon button was not drawn');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await phone.mouse.click(x, y);
  await phone.touchscreen.tap(x, y);
  await attack.focus();
  await expect(attack).not.toBeFocused();
  await phone.keyboard.press('Enter');
  expect(publicRolls).toBe(0);
  await expect(slip(page).locator('.target-list')).toHaveCount(0);
  await phoneHp(phone, 'heal', 1);
  await expect(attack).toBeEnabled();
  await expect(damage).toBeEnabled();
  await phone.context().close();
});

test('a receipt after closing reconciles only its own fight, once', async ({ page, browser }) => {
  const phone = await join(page, browser);
  const max = Number(await phone.locator('.hp-now').innerText());
  await typed(page, 'damage', '7');
  await phone.getByRole('button', { name: 'Принять −7' }).click();
  await expect(phoneHits(page)).toContainText(String(max - 7));
  await typed(page, 'damage', '4');
  await endFight(page);
  await expect(taken(page, 'Финн')).toHaveText(/^\s*7\b/);
  await phone.getByRole('button', { name: 'Принять −4' }).click();
  await expect(phone.locator('.hp-now')).toHaveText(String(max - 11));
  await expect(taken(page, 'Финн')).toHaveText('11', { timeout: 10_000 });
  await phone.reload();
  await waitForLinkedPhone(phone);
  await page.reload();
  await tab(page, 'story');
  await tool(page, 'fight');
  await press(page, '[data-act="g-war"]');
  await expect(taken(page, 'Финн')).toHaveText('11');
  await phone.context().close();
});

test('the table of blows says that a player’s answer is still awaited', async ({
  page,
  browser,
}) => {
  const phone = await join(page, browser);
  await typed(page, 'damage', '4');
  await endFight(page);
  const pending = page.locator('.leaf.l').getByText(/Ожидается ответ игрока об уроне/);
  await expect(pending).toBeVisible();
  await phone.getByRole('button', { name: 'Принять −4' }).click();
  await expect(pending).toHaveCount(0);
  await expect(taken(page, 'Финн')).toHaveText('4', { timeout: 10_000 });
  await phone.context().close();
});

test('a sword rolled on the phone keeps its original die and asks before striking at 35 feet', async ({
  page,
  browser,
}) => {
  const phone = await join(page, browser);
  await phone
    .locator('.weapon')
    .filter({ hasText: 'Длинный меч' })
    .getByRole('button', { name: /Атака/ })
    .click();
  const head = slip(page).locator('.slip-head h3');
  await expect(head).toContainText('Длинный меч');
  const original = /\d+/.exec(await head.innerText())?.[0] ?? '';
  expect(original).toBeTruthy();
  const target = slip(page).locator('.target-btn.side-hostile').first();
  await expect(target).toContainText('не достаёт');
  await target.click();
  await expect(slip(page).locator('.slip-warn')).toContainText('35 фт');
  await target.click();
  await expect(slip(page).locator('.slip-warn')).toBeVisible();
  await slip(page).locator('[data-act="fight-target-anyway"]').click();
  await expect(slip(page)).toContainText(`${original} против КД`);
  await phone.context().close();
});

test('the book rejects an attack sent before the hero was knocked out and delivered afterwards', async ({
  page,
  browser,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const phone = await join(page, browser, 'Тэс', { serviceWorkers: 'block', hasTouch: true });
  try {
    const max = Number(await phone.locator('.hp-now').innerText());
    const attack = phone
      .locator('.weapon')
      .filter({ hasText: 'Короткий лук' })
      .locator('[data-d20]');
    await typed(page, 'damage', String(max));
    await expect(phone.locator('.hurt-notice')).toBeVisible();
    // The roll waits on the wire until the hero is down. The sheet gives a post up after four
    // seconds (`remote/relay.ts`), and a slow browser needs longer than that for the knockout: the
    // held roll goes on by the test's own request, so it reaches the relay whether the sheet still
    // waits for the answer or not.
    await phone.route('**/rolls', async (route) => {
      await held;
      const response = await route.fetch().catch(() => null);
      if (response) await route.fulfill({ response }).catch(() => undefined);
    });
    const thrown = phone.waitForRequest('**/rolls');
    await attack.tap();
    await thrown;
    // The thrown die's result closes by itself too: the press on it gives up when it is gone.
    await phone
      .getByRole('button', { name: 'Закрыть результат' })
      .click({ timeout: 2000 })
      .catch(() => null);
    await phone.getByRole('button', { name: `Принять −${String(max)}` }).tap();
    await expect(slip(page).locator('.slip-hp.is-phone')).toContainText(`0/${String(max)}`);
    await expect(phone.locator('[data-id="sneak-attack"][data-p="feature"]')).toBeDisabled();
    release();
    await expect(
      page.getByText('Герой без сознания или недееспособен. Атака не принята.', { exact: true }),
    ).toBeVisible();
    await expect(slip(page).locator('.target-list')).toHaveCount(0);
    await expect(slip(page).locator('[data-purpose="attack"]')).toBeDisabled();
    await phoneHp(phone, 'heal', 1);
    await expect(slip(page).locator('.slip-hp')).toContainText(`1/${String(max)}`);
    await attack.press('Enter');
    await expect(slip(page).locator('.slip-head h3')).toContainText('Короткий лук');
    const target = slip(page).locator('.target-btn.side-hostile').first();
    await expect(target).toContainText('35 фт');
    await expect(target).not.toContainText('не достаёт');
    await target.click();
    await expect(slip(page).locator('.slip-warn')).toHaveCount(0);
    await expect(slip(page).locator('.verdict')).toBeVisible();
  } finally {
    release();
    await phone.context().close();
  }
});

test('the same sword reaches at five feet from the book and from the linked sheet', async ({
  page,
  browser,
}) => {
  await openBook(page);
  const code = await codeOf(page, 'Финн');
  await fight(page);
  // In a foe's turn the phone that joins later stays at the page with the arms.
  while (!(await page.locator('.bk .tents .side-hostile.now').count())) await next(page);
  const select = async (name: string, weapon: string) => {
    await named(page, name).click();
    await slip(page).locator('[data-act="fight-attack"]').filter({ hasText: weapon }).click();
  };
  const keeper = slip(page).locator('.target-btn').filter({ hasText: 'Смотритель причала' });
  await select('Тэс', 'Короткий лук');
  await expect(keeper).toContainText('35 фт');
  await expect(keeper).not.toContainText('не достаёт');
  await slip(page).locator('.slip-back').click();
  await select('Финн', 'Длинный меч');
  await expect(keeper).toContainText('35 фт · не достаёт');

  // Led by the hand to the square beside the keeper.
  const board = page.locator('.board');
  await board.scrollIntoViewIfNeeded();
  const square = await board.evaluate((el) => {
    const token = el.querySelector<HTMLElement>('.token');
    return el.getBoundingClientRect().width / Number(token?.style.getPropertyValue('--cells'));
  });
  const goal = await board.locator('[aria-label^="Смотритель причала"]').boundingBox();
  if (!goal) throw new Error('The figures are missing from the board');
  await drag(page, board.locator('[aria-label^="Финн"]'), {
    x: goal.x + goal.width / 2 - square,
    y: goal.y + goal.height / 2,
  });
  await expect(keeper).toContainText('5 фт · КД');
  await expect(keeper).not.toContainText('35 фт');
  await strike(page, keeper);

  const phone = await phoneAt(browser, code);
  await waitForLinkedPhone(phone);
  await phone.locator('.weapon').filter({ hasText: 'Длинный меч' }).locator('[data-d20]').click();
  await expect(slip(page).locator('.slip-head h3')).toHaveText(/^Длинный меч -?\d+: по кому\?$/);
  await expect(keeper).toContainText('5 фт · КД');
  await keeper.click();
  await expect(slip(page).locator('.verdict')).toBeVisible();
  await expect(slip(page).locator('.slip-warn')).toHaveCount(0);
  await phone.context().close();
});
