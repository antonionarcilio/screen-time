import type { Page } from '@playwright/test';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];

async function openMonitoredSites(
  openPage: (address: string, colorScheme: ColorScheme) => Promise<Page>,
  colorScheme: ColorScheme,
): Promise<Page> {
  const page = await openPage('options.html', colorScheme);
  await page.locator('[role="tab"][id$="-trigger-monitored-sites"]').click();
  await expect(page.getByRole('button', { name: 'Adicionar site' })).toBeVisible();
  return page;
}

async function screenshotDialog(page: Page, name: string): Promise<void> {
  await expect(page.getByRole('dialog')).toBeVisible();
  // Radix focuses the first field and Chromium paints a focus ring the prototype lacks.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

// The dialogs are driven through the real UI of the seeded Options page; each one is cancelled
// (or never submitted) so the shared seed stays as it was for the next spec.
for (const colorScheme of COLOR_SCHEMES) {
  test(`add site dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openMonitoredSites(openPage, colorScheme);
    await page.getByRole('button', { name: 'Adicionar site' }).click();
    await screenshotDialog(page, `${colorScheme}-add-dialog.png`);
  });

  test(`edit site dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openMonitoredSites(openPage, colorScheme);
    await page.getByRole('button', { name: 'Editar Facebook' }).click();
    await screenshotDialog(page, `${colorScheme}-edit-dialog.png`);
  });

  // Instagram has a limit in the seed, so removing it asks first.
  test(`remove site dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openMonitoredSites(openPage, colorScheme);
    await page.getByRole('button', { name: 'Remover Instagram' }).click();
    await screenshotDialog(page, `${colorScheme}-remove-dialog.png`);
  });
}
