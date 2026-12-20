import { expect, test } from '@playwright/test';

/**
 * Offline Stage 1300: the book carries every party size its campaign is written for. The DM picks
 * how many play on the front page; the heroes and the fights follow, and the choice stays.
 */
test('the DM picks the party size and the book follows', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  const sizes = page.getByRole('group', { name: 'Сколько игроков за столом' });
  await expect(sizes.getByRole('button')).toHaveText(['3', '4']);
  await expect(sizes.getByRole('button', { name: '4' })).toHaveAttribute('aria-pressed', 'true');
  // Every hero's page: the heroes' spreads, turned until the part ends.
  const heroNames = async () => {
    await page.locator('.bookmark[data-part="heroes"]').click();
    const names: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      names.push(...(await page.locator('.hero-page h3').allTextContents()));
      const head = await page.locator('.dm-running:not(.is-narrow)').textContent();
      if (!head?.includes('Герои')) break;
      await page.keyboard.press('ArrowRight');
    }
    return [...new Set(names)];
  };
  expect(await heroNames()).toContain('Мика Переплёт');

  const front = () => page.getByRole('button', { name: 'Начало', exact: true }).click();
  await front();
  await sizes.getByRole('button', { name: '3' }).click();
  await expect(sizes.getByRole('button', { name: '3' })).toHaveAttribute('aria-pressed', 'true');
  // Three: two men and a woman (offline Stage 1630) — the gnome stays, the healer steps aside.
  const three = await heroNames();
  expect(three).toEqual(['Финн Меднолист', 'Тэс Быстрый Стежок', 'Мика Переплёт']);

  await page.reload();
  await front();
  await expect(
    page
      .getByRole('group', { name: 'Сколько игроков за столом' })
      .getByRole('button', { name: '3' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('the DM picks who plays from every hero the book has', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  const who = page.getByRole('group', { name: 'Кто играет' });
  const hero = (name: string) => who.getByRole('button', { name: new RegExp(`^${name}`) });
  await expect(who.getByRole('button')).toHaveCount(4);
  // Four play: everyone is in, and nobody else can come.
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(4);

  // One steps aside: three play, and the number follows.
  await hero('Финн Меднолист').click();
  await expect(hero('Финн Меднолист')).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page
      .getByRole('group', { name: 'Сколько игроков за столом' })
      .getByRole('button', { name: '3' }),
  ).toHaveAttribute('aria-pressed', 'true');
  // Three is the book's least: nobody of the three can leave before another comes.
  await expect(hero('Ася Вереск')).toBeDisabled();
  await expect(hero('Финн Меднолист')).toBeEnabled();
  await page.locator('.bookmark[data-part="heroes"]').click();
  await expect(page.locator('.hero-page h3').first()).toHaveText('Тэс Быстрый Стежок');

  // The pick stays after the page is opened again; another number brings the book's own heroes.
  await page.reload();
  await page.getByRole('button', { name: 'Начало', exact: true }).click();
  await expect(hero('Финн Меднолист')).toHaveAttribute('aria-pressed', 'false');
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(3);
  const sizes = page.getByRole('group', { name: 'Сколько игроков за столом' });
  await sizes.getByRole('button', { name: '4' }).click();
  await expect(who.locator('[aria-pressed="true"]')).toHaveCount(4);
  await sizes.getByRole('button', { name: '3' }).click();
  await expect(hero('Ася Вереск')).toHaveAttribute('aria-pressed', 'false');
  await expect(hero('Мика Переплёт')).toHaveAttribute('aria-pressed', 'true');
});

test('a fight seats the heroes who play, not the ones the book wrote it with', async ({ page }) => {
  await page.goto('/#dm-lighthouse');
  await page
    .getByRole('group', { name: 'Сколько игроков за столом' })
    .getByRole('button', { name: '3' })
    .click();
  await page.locator('.bookmark[data-part="fights"]').click();
  await page.getByRole('button', { name: 'Начать бой' }).click();
  await expect(page.locator('.spread.is-sheet .fsheet')).toBeVisible();
  const party = page.locator('.faces li.side-party .face');
  await expect(party).toHaveCount(3);
  // Three: Финн, Тэс and Мика (two men and a woman) — each a hero with a face, none a bare key.
  for (const name of ['Финн Меднолист', 'Тэс Быстрый Стежок', 'Мика Переплёт'])
    await expect(page.locator(`.faces .face[aria-label^="${name},"]`)).toHaveCount(1);
  await expect(page.locator('.faces .face[aria-label^="asya"]')).toHaveCount(0);
});
