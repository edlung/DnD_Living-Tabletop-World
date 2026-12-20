import { expect, type Page } from '@playwright/test';

/** Wait for a status acknowledgement from an open DM book before sending a one-shot message. */
export async function waitForLinkedPhone(phone: Page): Promise<void> {
  await expect(phone.locator('.player')).toHaveAttribute('data-link', 'ok', { timeout: 30_000 });
}
