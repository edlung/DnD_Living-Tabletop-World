import { expect, test, type Page } from '@playwright/test';
import { waitForLinkedPhone } from './linked-phone.ts';

async function chapter(dm: Page, n: number) {
  await dm.getByRole('button', { name: 'Оглавление', exact: true }).click();
  await dm
    .locator('.path-go')
    .nth(n - 1)
    .click();
}
async function begin(dm: Page, n: number) {
  await chapter(dm, n);
  await dm.getByRole('button', { name: 'Начать вечер', exact: true }).click();
}
async function ending(dm: Page) {
  for (let i = 0; i < 4; i++) await dm.locator('button.step-next').click();
  await expect(dm.locator('.outcomes')).toBeVisible();
}
const line = (dm: Page, name: string) =>
  dm
    .locator('.ifthen > div')
    .filter({ has: dm.getByText(name, { exact: true }) })
    .getByRole('button');
async function cast(dm: Page) {
  await dm.locator('.close-apart summary').first().click();
  await dm.getByRole('button', { name: 'Итог вечера на ТВ', exact: true }).click();
}
test('one fate for Severin, independent pause, and the same selection on a replay', async ({
  page,
  context,
}) => {
  await page.goto('/#dm-lighthouse');
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await begin(page, 12);
  await ending(page);
  const kept = 'Северин остался ограниченным специалистом',
    gone = 'Северин отстранён',
    pause = 'Была выбрана короткая пауза';
  await line(page, kept).click();
  await line(page, gone).click();
  await line(page, pause).click();
  await expect(line(page, kept)).toHaveAttribute('aria-pressed', 'false');
  await cast(page);
  const card = tv.locator('.tv-stage > :last-child');
  await expect(card).toContainText(gone);
  await expect(card).toContainText(pause);
  await expect(card).not.toContainText(kept);
  await line(page, kept).click();
  await expect(line(page, gone)).toHaveAttribute('aria-pressed', 'false');
  await line(page, gone).click();
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await expect(card).toContainText(gone);
  await expect(card).not.toContainText(kept);
  await expect(line(page, gone)).toBeDisabled();
  await expect(line(page, gone)).toHaveAttribute('aria-pressed', 'true');
  await begin(page, 12);
  await ending(page);
  await expect(line(page, gone)).toHaveAccessibleName(/Повторить/);
  await expect(line(page, gone)).toHaveAttribute('aria-pressed', 'false');
  await line(page, gone).click();
  await cast(page);
  await expect(card).toContainText(gone);
  await expect(card).not.toContainText(pause);
  await line(page, kept).click();
  await cast(page);
  await expect(card).toContainText(kept);
  await expect(card).not.toContainText(gone);
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 10);
  await ending(page);
  await line(page, gone).click();
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 10);
  await ending(page);
  await expect(line(page, gone)).toHaveAccessibleName(/Повторить/);
  await line(page, gone).click();
  await cast(page);
  await expect(card).toContainText(gone);
});

test('the DM reads the selected route and can record retreat or the table’s own ending', async ({
  page,
  context,
}) => {
  await page.goto('/#dm-lighthouse');
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  await begin(page, 11);
  await ending(page);
  for (const s of [
    'Общий Маяк обновлён',
    'Создана сеть фонарей',
    'Согласована короткая пауза',
    'Выбрана безопасная стоянка',
  ]) {
    await line(page, s).click();
    await expect(page.locator('.aftermath')).toContainText(s);
    await line(page, s).click();
  }
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 11);
  await ending(page);
  const shelter = 'Выбрана безопасная стоянка';
  await line(page, shelter).click();
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 11);
  await ending(page);
  await expect(line(page, shelter)).toHaveAccessibleName(/Повторить/);
  await line(page, shelter).click();
  await cast(page);
  await expect(tv.locator('.tv-stage > :last-child')).toContainText(shelter);
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 1);
  await ending(page);
  for (const choice of [
    'Герои помогли смотрителям без боя',
    'Группа победила смотрителей',
    'Группа отступила к служебному входу',
  ]) {
    await line(page, choice).click();
    await expect(page.locator('.aftermath')).toContainText(choice);
  }
  await expect(page.locator('.aftermath')).toContainText('Руна');
  await page.getByLabel('Свой исход для стола').fill('Команда вернулась за грушами');
  await page.getByRole('button', { name: 'Добавить в итог' }).click();
  await cast(page);
  await expect(tv.locator('.tv-stage > :last-child')).toContainText('Команда вернулась за грушами');
});

test("islands already played are marked in the DM's choice; the chosen island opens next", async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await begin(page, 1);
  await ending(page);
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await page.locator('.close-evening button.primary').click();
  await expect(
    page.getByRole('heading', { name: 'Дом, который выбрал дорогу', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Начать вечер', exact: true }).click();
  await ending(page);
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 4);
  await ending(page);
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  await begin(page, 3);
  await ending(page);
  await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
  // The islands go in any order: the DM picks the next one; those already played are marked.
  const routes = page.locator('.close-evening .route-choice');
  await expect(
    routes.getByRole('button', { name: /Книга с двумя правдивыми концами · были/ }),
  ).toBeVisible();
  const next = routes.getByRole('button', { name: /Цена хорошей истории · ещё нет/ });
  await next.click();
  await expect(
    page.getByRole('heading', { name: 'Цена хорошей истории', exact: true }),
  ).toBeVisible();
});

test('clues can be confirmed independently of a step, and the epilogue leaves the dice in the tray', async ({
  page,
}) => {
  await page.goto('/#dm-lighthouse');
  await begin(page, 1);
  await page.locator('.step-next').click();
  await expect(page.locator('.check-card')).toContainText('при желании');
  await expect(page.getByRole('button', { name: 'Бросить себе к20' }).first()).toBeVisible();
  await page.locator('.step-next').click();
  await expect(page.locator('.check-card [data-act="roll"]')).toBeVisible();
  const step = page
    .locator('.step')
    .filter({ has: page.locator('[data-act="clue"][data-key="festival-loop"]') });
  const mark = step.locator('[data-act="found"]');
  await expect(mark).toHaveAttribute('aria-pressed', 'false');
  await step.locator('button[data-act="step-done"]').click();
  await expect(mark).toHaveAttribute('aria-pressed', 'false');
  await mark.click();
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Оглавление', exact: true }).click();
  await expect(page.locator('.path-go').first()).toContainText('найдено 1 из 2');
  await chapter(page, 1);
  await page.locator('.step-next').click();
  await page.locator('.step-next').click();
  await mark.click();
  await expect(mark).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.bookmark[data-part="clues"]').click();
  await expect(page.locator('#clue-festival-loop [data-act="found"]')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.getByRole('button', { name: 'Оглавление', exact: true }).click();
  await expect(page.locator('.path-go').first()).toContainText('найдено 0 из 2');
  await chapter(page, 12);
  for (let i = 0; i < 3; i++) await page.locator('.step-next').click();
  await expect(page.locator('.check-card')).toContainText('Никаких проверок');
  await expect(page.getByRole('button', { name: 'Бросить себе к20' })).toHaveCount(0);
  await expect(page.locator('.tray [data-die="20"]')).toBeAttached();
});

test('a laptop player can use hit points in the middle of the attack list', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/#player-lighthouse');
  await page.locator('.picker-hero').filter({ hasText: 'Тэс' }).click();
  await page.getByRole('button', { name: 'Атаки', exact: true }).click();
  const hp = page.locator('.hp-open');
  await expect(hp).toBeInViewport({ ratio: 1 });
  await page.locator('.player .abilities').scrollIntoViewIfNeeded();
  await expect(hp).toBeInViewport({ ratio: 1 });
  await hp.click();
  const sheet = page.getByRole('dialog', { name: 'Хиты' });
  const max = Number(await hp.locator('.hp-now').innerText());
  await expect(sheet).toBeVisible();
  await page.keyboard.press('3');
  await sheet.getByRole('button', { name: 'Урон', exact: true }).click();
  await expect(hp.locator('.hp-now')).toHaveText(String(max - 3));
  await hp.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('3');
  await sheet.getByRole('button', { name: 'Лечение', exact: true }).press('Enter');
  await expect(hp.locator('.hp-now')).toHaveText(String(max));
});

test('DM, linked player and TV complete all twelve evenings and thirty-six scenes', async ({
  page,
  browser,
  context,
}) => {
  // Ten minutes were not enough for it in iPad WebKit on a hosted runner (PR 242); there it runs in
  // Chromium, and in iPad WebKit on a laptop and against the live site.
  test.skip(
    test.info().project.name === 'ipad' &&
      !!process.env['CI'] &&
      !process.env['LTW_TABLE_BASE_URL'],
    'too slow for WebKit on a hosted runner',
  );
  test.setTimeout(180000);
  await page.goto('/#dm-lighthouse');
  await page.locator('.bookmark[data-part="heroes"]').click();
  const link = (await page.locator('.hero-page svg.qr').first().getAttribute('data-link')) ?? '';
  expect(link).toContain('#hero-');
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await phone.goto('/' + link.slice(link.indexOf('#')));
  await waitForLinkedPhone(phone);
  const tv = await context.newPage();
  await tv.goto('/#tv-lighthouse');
  try {
    let optionsShown = 0;
    let fights = 0;
    const discoveries = new Set<string>();
    for (const n of [1, 2, 4, 3, 5, 6, 7, 8, 9, 10, 11, 12]) {
      await begin(page, n);
      for (let i = 0; i < 3; i++) {
        await page.locator('.step-next').click();
        await expect(page.locator('.scene-title').first()).toBeVisible();
        if (i === 0) {
          await page.locator('.stack [data-act="cast"]').first().click();
          await expect(tv.locator('.tv-stage > :last-child')).toHaveClass(/tv-scene/);
          await phone.locator('[data-label="Внимательность"]').click();
          await expect(
            page.locator('.toast').filter({ hasText: 'Внимательность' }).last(),
          ).toBeVisible();
          const close = phone.getByRole('button', { name: 'Закрыть результат' });
          if (await close.isVisible()) await close.click();
        }
        const finds = page.locator('.step-head [data-act="found"]');
        for (const mark of await finds.all()) {
          const key = await mark.getAttribute('data-key');
          if (key && !discoveries.has(key)) {
            await mark.click();
            await expect(mark).toHaveAttribute('aria-pressed', 'true');
            discoveries.add(key);
          }
        }
        const fight = page.locator('.fight-card [data-act="start-fight"]');
        if (await fight.count()) {
          const scene = await page.locator('.scene-title').first().innerText();
          await fight.click();
          await expect(tv.locator('.tv-stage > :last-child')).toHaveClass(/tv-fight/);
          const preview = page.locator('.pip [data-act="pip-close"]');
          if (await preview.isVisible()) await preview.click();
          const turns = await page.locator('.faces .face').count();
          for (let turn = 0; turn < turns; turn++)
            await page.locator('[data-act="fight-next"]').click();
          await expect(page.locator('.round-label b')).toHaveText('2');
          await page.locator('[data-act="fight-end-ask"]').click();
          await page.locator('[data-act="fight-end"]').click();
          await expect(page.locator('.summary-lead')).toContainText('Раундов: 2');
          await page.getByRole('button', { name: 'Закрыть итог' }).click();
          await expect(page.locator('.scene-title').first()).toHaveText(scene);
          fights++;
        }
      }
      await page.locator('.step-next').click();
      const options = page.locator('.outcome-toggle');
      for (let i = 0; i < (await options.count()); i++) {
        const opt = options.nth(i);
        const words = await opt.locator('..').locator('dt').innerText();
        await opt.click();
        await cast(page);
        await expect(tv.locator('.tv-stage > :last-child')).toContainText(words);
        optionsShown++;
        if (i + 1 < (await options.count())) await opt.click();
      }
      await page.getByRole('button', { name: 'Закончить вечер', exact: true }).click();
      await expect(phone.locator('.hand-notice')).toContainText('Вечер окончен');
    }
    await page.getByRole('button', { name: 'Конец истории на ТВ', exact: true }).click();
    const end = tv.locator('.tv-stage > :last-child');
    expect(optionsShown).toBe(29);
    expect(discoveries.size).toBe(22);
    expect(fights).toBe(3);
    for (const count of ['Вечеров за столом 12', 'Сцен 36', 'Боёв 3', 'Бросков на столе 12'])
      await expect(end).toContainText(count);
    await expect(tv.locator('.throw')).toBeHidden({ timeout: 15000 });
    await expect(tv.locator('.tv-stage > .is-leaving')).toHaveCount(0);
    await tv.screenshot({
      path: test.info().outputPath('campaign-ending.jpg'),
      type: 'jpeg',
      quality: 85,
    });
    await page.locator('.bookmark[data-part="clues"]').click();
    await expect(page.locator('.clues .found-toggle[aria-pressed="true"]')).toHaveCount(22);
  } finally {
    await phone.close();
  }
});
