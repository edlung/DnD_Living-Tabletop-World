import type { Browser, Page } from '@playwright/test';

import { waitForLinkedPhone } from './linked-phone.ts';
import { heroCode, phoneAt, press, tab } from './the-book.ts';

/** A hero's own page in the book, by the hero's key. */
export async function openHero(page: Page, hero: string): Promise<void> {
  await tab(page, 'heroes');
  await press(page, `.leaf.l [data-act="g-hero"][data-key="${hero}"]`);
}

/** A player's phone that opened a hero's code and is heard by the master's book. */
export async function linkedPhone(browser: Browser, address: string): Promise<Page> {
  const phone = await phoneAt(browser, address);
  await waitForLinkedPhone(phone);
  return phone;
}

/** The hero's page in the book, and the phone of the player who opened its code. */
export async function heroWithPhone(page: Page, browser: Browser, hero = 'finn'): Promise<Page> {
  await openHero(page, hero);
  return linkedPhone(browser, await heroCode(page));
}

/** A bookmark of the hero's sheet: deeds, skills, bag, diary. */
export const sheetPage = (phone: Page, name: string): Promise<void> =>
  phone.locator(`.p-tabs [data-page="${name}"]`).click();
