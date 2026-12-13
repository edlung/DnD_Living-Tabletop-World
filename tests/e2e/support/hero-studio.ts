import { expect, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

/** Provider fixtures are confined to this browser's requests. The final hero still goes through the server. */
export async function checkStudioProofs(player: Page, form: Locator) {
  const paths = /\/characters\/studio(?:\/|$)/;
  const id = '6c9f868a-b0d1-4fea-ab06-04bdf1fbcc67';
  const illustration = await readFile(
    new URL(
      '../../../apps/web/src/visual/campaign-themes/lighthouse/frontispiece.webp',
      import.meta.url,
    ),
  );
  const counts = { words: 0, portrait: 0 };
  await player.route(paths, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/words')) {
      counts.words++;
      await route.fulfill({
        json: {
          status: 'words',
          words: { description: 'Синий плащ.', backstory: 'Выросла у моря.' },
        },
      });
    } else if (url.pathname.endsWith('/portrait')) {
      counts.portrait++;
      await route.fulfill({ json: { status: 'portrait', portraitId: id } });
    } else if (url.pathname.endsWith('/' + id)) {
      await route.fulfill({ contentType: 'image/webp', body: illustration });
    } else {
      await route.fulfill({ json: { portrait: true, words: 'available' } });
    }
  });
  try {
    const selector = form.getByRole('combobox', { name: 'Перейти к шагу' });
    await selector.selectOption('5');
    await selector.selectOption('6');
    await form.getByRole('button', { name: 'Нарисовать портрет' }).click();
    await expect(form.getByRole('img', { name: 'Портрет героя' })).toBeVisible();
    await form.getByRole('button', { name: 'Выбрать этот портрет' }).click();
    await expect(form.getByRole('status').filter({ hasText: 'Портрет выбран' })).toBeVisible();
    await form.getByRole('button', { name: 'Убрать портрет' }).click();
    await form.getByLabel('Описание героя', { exact: true }).fill('Моё описание.');
    await form.getByRole('button', { name: 'Предложить описание и историю' }).click();
    await expect(form.getByLabel('Описание героя', { exact: true })).toHaveValue('Моё описание.');
    await form.getByRole('button', { name: 'Взять за основу' }).click();
    await expect(form.getByLabel('Предыстория для вас и мастера')).toHaveValue('Выросла у моря.');
    expect(counts).toEqual({ words: 1, portrait: 1 });
  } finally {
    await player.unroute(paths);
  }
}
