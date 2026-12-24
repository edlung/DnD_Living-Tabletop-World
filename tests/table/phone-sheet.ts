import { expect, type Page } from '@playwright/test';

import { importedBook, importedId } from './imported-book.ts';

/**
 * How the journeys turn a hero's sheet on a phone: its pages behind the four bookmarks (`data-page`:
 * deeds, skills, bag, diary), a throw waited for and put away, a hero of another class.
 */
export async function leaf(phone: Page, name: 'deeds' | 'skills' | 'bag' | 'diary'): Promise<void> {
  await phone.locator(`.p-tabs [data-page="${name}"]`).click();
  await expect(phone.locator(`.p-page[data-of="${name}"]`)).toBeVisible();
}

/** The first minute's words and Safari's note were read on another evening: the sheet as it lies. */
export async function notesRead(phone: Page): Promise<void> {
  await phone.addInitScript(() => {
    localStorage.setItem('ltw-table:grimoire:player-learnt', 'true');
    localStorage.setItem('ltw-table:meta:keep-note', 'true');
  });
}

/** Who the hero is by trade, under the name. */
export const trade = (phone: Page) => phone.locator('.p-name > p').first();
/** The armour class at the head of the sheet. */
export const armour = (phone: Page) =>
  phone.locator('.p-facts > span', { hasText: 'КД' }).locator('strong');

export const hpNow = async (phone: Page): Promise<number> =>
  Number(await phone.locator('.hp-now').textContent());

/** Puts the throw's result away and waits until it is gone. */
export async function closeThrow(phone: Page): Promise<void> {
  await phone.getByRole('button', { name: 'Закрыть результат' }).click();
  await expect(phone.locator('.throw')).toHaveCount(0);
}

/** Waits until the dice lie still, puts the throw away and returns its total. */
export async function landed(phone: Page): Promise<number> {
  const total = phone.locator('.throw.is-done [data-roll-result]');
  await expect(total).toHaveText(/^-?\d+$/, { timeout: 20_000 });
  const value = Number(await total.textContent());
  await closeThrow(phone);
  return value;
}

/** The level one step up, on the diary's page; the sheet comes back open there. */
export async function levelUp(phone: Page, to: number): Promise<void> {
  await leaf(phone, 'diary');
  await phone.getByRole('button', { name: 'Уровень выше' }).click();
  await expect(phone.locator('.player-level .p-level b')).toHaveText(String(to));
}

/** The sheet of a Lighthouse hero whom the master gave another class (`hero-class.ts`). */
export async function sheetAs(page: Page, hero: string, build: string): Promise<void> {
  await page.goto('/#start');
  await page.evaluate(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
    },
    { key: `ltw-table:heroclass:lighthouse:${hero}`, value: build },
  );
  await page.goto(`/#player-lighthouse-${hero}`);
}

/** «Корона из чужих костей», a book with seven heroes, put on the shelf from its file. */
export async function crownOnShelf(page: Page): Promise<string> {
  await page.goto('/#start-drawer');
  await page.locator('input[data-x="add"]').setInputFiles(await importedBook());
  await expect(page.locator('.drawer-said', { hasText: 'стоит на полке' })).toBeVisible();
  return importedId;
}
