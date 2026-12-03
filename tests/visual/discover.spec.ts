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

async function openDiscoverTab(page: Page): Promise<void> {
  await page.locator('[role="tab"][id$="-trigger-discover"]').click();
  await expect(page.locator('[role="tabpanel"]:visible')).toBeVisible();
}

// Radix focuses the first control of a dialog and Chromium paints a focus ring the prototype lacks.
async function screenshotWithoutFocus(page: Page, name: string): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

// Turns "monitor everything" off the way the options page reads it; restores the stored settings
// afterwards so the seed the later specs rely on is untouched.
async function withMonitoringModeOff(page: Page, body: () => Promise<void>): Promise<void> {
  const original = await page.evaluate(
    async () => (await chrome.storage.local.get('settings')).settings,
  );
  await page.evaluate(
    (settings) =>
      chrome.storage.local.set({
        settings: { ...(settings as object), monitoringMode: 'allowlist' },
      }),
    original,
  );
  try {
    await body();
  } finally {
    await page.evaluate((settings) => chrome.storage.local.set({ settings }), original);
  }
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`discover with the mode off in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDiscoverTab(page);
    await withMonitoringModeOff(page, async () => {
      await expect(page.getByRole('status')).toBeVisible();
      await screenshotWithoutFocus(page, `${colorScheme}-discover-mode-off.png`);
    });
  });

  // Cancelled, never confirmed, so the observed data of the shared seed stays as it was.
  test(`exclude site dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDiscoverTab(page);
    await page
      .getByRole('button', { name: /^Excluir / })
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-discover-exclude-dialog.png`);
  });
}
