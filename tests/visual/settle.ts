import type { Page } from '@playwright/test';

/** Waits for the web fonts (a late font shifts text and breaks every pixel comparison). */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
}
