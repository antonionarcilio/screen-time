import type { Page } from '@playwright/test';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

// Runs inside the extension page, where the browser provides `chrome`; only what this spec uses.
declare const chrome: {
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
    };
  };
};

const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];

async function openLimitsTab(page: Page): Promise<void> {
  await page.locator('[role="tab"][id$="-trigger-limits"]').click();
  await expect(page.locator('[role="tabpanel"]:visible')).toBeVisible();
}

// Radix focuses the first field of a dialog and Chromium paints a focus ring the prototype lacks.
async function screenshotWithoutFocus(page: Page, name: string): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

// Writes the stored limits the way the options page reads them; restores them afterwards so the
// seed the later specs rely on is untouched.
async function withoutLimits(page: Page, body: () => Promise<void>): Promise<void> {
  const original = await page.evaluate(
    async () => (await chrome.storage.local.get('limits')).limits,
  );
  await page.evaluate(() => chrome.storage.local.set({ limits: [] }));
  try {
    await body();
  } finally {
    await page.evaluate((limits) => chrome.storage.local.set({ limits }), original);
  }
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`limits empty state in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openLimitsTab(page);
    await withoutLimits(page, async () => {
      await expect(page.getByRole('button', { name: 'Criar limite' })).toBeVisible();
      await screenshotWithoutFocus(page, `${colorScheme}-limits-empty.png`);
    });
  });

  test(`new limit dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openLimitsTab(page);
    await withoutLimits(page, async () => {
      await page.getByRole('button', { name: 'Criar limite' }).click();
      await expect(page.getByRole('dialog', { name: 'Novo limite diário' })).toBeVisible();
      await screenshotWithoutFocus(page, `${colorScheme}-limits-new-dialog.png`);
    });
  });

  test(`edit limit dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openLimitsTab(page);
    await page.getByRole('button', { name: 'Editar limite de YouTube' }).click();
    await expect(page.getByRole('dialog', { name: 'Editar limite' })).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-limits-edit-dialog.png`);
  });

  test(`delete limit dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openLimitsTab(page);
    await page.getByRole('button', { name: 'Remover limite de YouTube' }).click();
    await expect(page.getByRole('dialog', { name: 'Remover limite de YouTube?' })).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-limits-delete-dialog.png`);
  });
}
