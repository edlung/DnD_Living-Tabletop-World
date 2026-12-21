import { expect, test, type Page } from '@playwright/test';
import { waitForLinkedPhone } from './linked-phone.ts';

async function join(dm: Page, phone: Page, heroIndex = 0) {
  await dm.goto('/#dm-lighthouse');
  await dm.locator('.bookmark[data-part="heroes"]').click();
  const hero = dm.locator('.hero-page').nth(heroIndex);
  const link = (await hero.locator('svg.qr').getAttribute('data-link')) ?? '';
  expect(link).toContain('#hero-');
  const name = (await hero.locator('h3').first().innerText()).trim();
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto('/' + link.slice(link.indexOf('#')));
  await waitForLinkedPhone(phone);
  await dm.locator('.bookmark[data-part="fights"]').click();
  await dm.getByRole('button', { name: 'Начать бой' }).first().click();
  await closePreview(dm);
  await dm.locator('.faces .face[aria-label^="' + name + '"]').click();
  await expect(dm.locator('.slip-hp.is-phone')).toBeVisible();
  return name;
}
/**
 * The table's preview in the book's corner is out of the way. It hides by itself after 4.5 seconds
 * (`dm/book.ts`): a press that started on it gives up instead of waiting for it to come back.
 */
async function closePreview(dm: Page) {
  await dm
    .locator('.pip [data-act="pip-close"]')
    .click({ timeout: 2000 })
    .catch(() => null);
}
async function declare(dm: Page, n: number) {
  await dm.locator('[data-act="fight-keypad"][data-purpose="damage"]').click();
  for (const ch of String(n)) await dm.locator('.keypad [data-key="' + ch + '"]').click();
  await dm.locator('.keypad [data-key="ok"]').click();
}
test('a player at zero cannot send an attack or damage and can recover', async ({
  page,
  browser,
}) => {
  const phone = await browser.newPage({ hasTouch: true });
  try {
    await join(page, phone);
    let publicRolls = 0;
    phone.on('request', (req) => {
      if (req.url().endsWith('/rolls')) publicRolls++;
    });
    const hp = Number(await phone.locator('.hp-now').innerText());
    await declare(page, hp);
    await phone.getByRole('button', { name: 'Принять −' + String(hp) }).click();
    await expect(page.locator('.slip-hp.is-phone b').first()).toContainText('0/' + String(hp));
    const attack = phone.locator('.weapon [data-d20]').first();
    const damage = phone.locator('.weapon .is-damage').first();
    await expect(attack).toBeDisabled();
    await expect(damage).toBeDisabled();
    await expect(phone.locator('.death-slot')).toBeVisible();
    await attack.scrollIntoViewIfNeeded();
    const box = await attack.boundingBox();
    if (!box) throw new Error('The weapon button was not drawn');
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await phone.mouse.click(x, y);
    await phone.touchscreen.tap(x, y);
    await attack.focus();
    await expect(attack).not.toBeFocused();
    await phone.keyboard.press('Enter');
    expect(publicRolls).toBe(0);
    await expect(page.locator('.target-list')).toHaveCount(0);
    await phone.getByRole('button', { name: 'Плюс хит' }).click();
    await expect(attack).toBeEnabled();
    await expect(damage).toBeEnabled();
  } finally {
    await phone.close();
  }
});

test('a receipt after closing reconciles only its own fight, once', async ({ page, browser }) => {
  const phone = await browser.newPage();
  try {
    const name = await join(page, phone);
    const max = Number(await phone.locator('.hp-now').innerText());
    await declare(page, 7);
    await phone.getByRole('button', { name: 'Принять −7' }).click();
    await expect(page.locator('.slip-hp.is-phone b').first()).toContainText(String(max - 7));
    await declare(page, 4);
    await page.locator('[data-act="fight-end-ask"]').click();
    await page.locator('[data-act="fight-end"]').click();
    const row = page.locator('.summary-table tr').filter({ hasText: name });
    await expect(row.locator('td').nth(2)).toContainText('7');
    const pending = page.getByText(/Ожидается ответ игрока об уроне/);
    await expect(pending).toBeVisible();
    await phone.getByRole('button', { name: 'Принять −4' }).click();
    await expect(phone.locator('.hp-now')).toHaveText(String(max - 11));
    await expect(pending).toHaveCount(0);
    await expect(row.locator('td').nth(2)).toHaveText('11', { timeout: 10000 });
    await phone.reload();
    await waitForLinkedPhone(phone);
    await page.reload();
    await expect(
      page.locator('.summary-table tr').filter({ hasText: name }).locator('td').nth(2),
    ).toHaveText('11');
  } finally {
    await phone.close();
  }
});
test('a sword rolled on the phone keeps its original die and asks before striking at 35 feet', async ({
  page,
  browser,
}) => {
  const phone = await browser.newPage();
  try {
    await join(page, phone);
    await phone
      .locator('.weapon')
      .filter({ hasText: 'Длинный меч' })
      .getByRole('button', { name: /Атака/ })
      .click();
    const head = page.locator('.slip-head h3');
    await expect(head).toContainText('Длинный меч');
    const original = (await head.innerText()).match(/\d+/)?.[0] ?? '';
    expect(original).toBeTruthy();
    const target = page.locator('.target-btn.side-hostile').first();
    await expect(target).toContainText('не достаёт');
    await target.click();
    await expect(page.locator('.slip-warn')).toContainText('35 фт');
    await target.click();
    await expect(page.locator('.slip-warn')).toBeVisible();
    await page.getByRole('button', { name: /Всё равно/ }).click();
    await expect(page.locator('.slip')).toContainText(original + ' против КД');
  } finally {
    await phone.close();
  }
});
test('the book rejects an attack sent before the hero was knocked out and delivered afterwards', async ({
  page,
  browser,
}) => {
  const phone = await browser.newPage({ serviceWorkers: 'block', hasTouch: true });
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    await join(page, phone, 1);
    const max = Number(await phone.locator('.hp-now').innerText());
    const attack = phone
      .locator('.weapon')
      .filter({ hasText: 'Короткий лук' })
      .locator('[data-d20]');
    await declare(page, max);
    // The roll waits on the wire until the hero is down. The card gives a post up after four
    // seconds (`remote/relay.ts`), and a slow browser needs longer than that for the knockout: the
    // held roll goes on by the test's own request, so it reaches the relay whether the card still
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
    await phone.getByRole('button', { name: 'Принять −' + String(max) }).tap();
    await expect(page.locator('.slip-hp.is-phone')).toContainText('0/' + String(max));
    await expect(phone.locator('[data-id="sneak-attack"][data-p="feature"]')).toBeDisabled();
    release();
    await expect(
      page.getByText('Герой без сознания или недееспособен. Атака не принята.', { exact: true }),
    ).toBeVisible();
    await expect(page.locator('.target-list')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Атака: ввести число' })).toBeDisabled();
    await phone.getByRole('button', { name: 'Плюс хит' }).press('Enter');
    await expect(page.locator('.slip-hp')).toContainText('1/' + String(max));
    await attack.press('Enter');
    await expect(page.locator('.slip-head h3')).toContainText('Короткий лук');
    const target = page.locator('.target-btn.side-hostile').first();
    await expect(target).toContainText('35 фт');
    await expect(target).not.toContainText('не достаёт');
    await target.click();
    await expect(page.locator('.slip-warn')).toHaveCount(0);
    await expect(page.locator('.verdict')).toBeVisible();
  } finally {
    release();
    await phone.close();
  }
});

test('the same sword reaches at five feet from the book and from the linked card', async ({
  page,
  browser,
}) => {
  const phone = await browser.newPage();
  try {
    await page.goto('/#dm-lighthouse');
    await page.locator('.bookmark[data-part="heroes"]').click();
    const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
    expect(link).toContain('#hero-');
    await page.locator('.bookmark[data-part="fights"]').click();
    await page.getByRole('button', { name: 'Начать бой' }).first().click();
    await closePreview(page);
    const select = async (name: string, weapon: string) => {
      await page.locator('.faces .face[aria-label^="' + name + '"]').click();
      await page.locator('[data-act="fight-attack"]').filter({ hasText: weapon }).click();
    };
    const keeper = page.locator('.target-btn').filter({ hasText: 'Смотритель причала' });
    await select('Тэс', 'Короткий лук');
    await expect(keeper).toContainText('35 фт');
    await expect(keeper).not.toContainText('не достаёт');
    await page.locator('[data-act="fight-idle"]').click();
    await select('Финн', 'Длинный меч');
    await expect(keeper).toContainText('35 фт · не достаёт');
    const board = page.locator('.fsheet .board');
    await board.scrollIntoViewIfNeeded();
    const cellWidth = await board.evaluate(
      (el) =>
        el.getBoundingClientRect().width / Number(getComputedStyle(el).getPropertyValue('--gw')),
    );
    const origin = await board.getByRole('button', { name: /^Финн/ }).boundingBox();
    const goal = await board
      .getByRole('button', { name: 'Смотритель причала', exact: true })
      .boundingBox();
    if (!origin || !goal) throw new Error('The figures are missing from the board');
    await page.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2);
    await page.mouse.down();
    await page.mouse.move(goal.x + goal.width / 2 - cellWidth, goal.y + goal.height / 2, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(keeper).toContainText('5 фт · КД');
    await keeper.click();
    await expect(page.locator('.verdict')).toBeVisible();
    await phone.goto('/' + link.slice(link.indexOf('#')));
    await waitForLinkedPhone(phone);
    await phone.locator('.weapon').filter({ hasText: 'Длинный меч' }).locator('[data-d20]').click();
    await expect(keeper).toContainText('5 фт · КД');
    await keeper.click();
    await expect(page.locator('.verdict')).toBeVisible();
    await expect(page.locator('.slip-warn')).toHaveCount(0);
  } finally {
    await phone.close();
  }
});
