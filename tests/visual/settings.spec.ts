import type { Page } from '@playwright/test';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

// Runs inside the extension page, where the browser provides `chrome`; only what this spec uses.
declare const chrome: {
  storage: {
    local: {
      get(key: string): Promise<Record<string, Record<string, unknown>>>;
      set(items: Record<string, unknown>): Promise<void>;
    };
  };
};

const TALL_VIEWPORT_HEIGHT = 1400;
const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];
const MONITOR_EVERYTHING = 'Monitorar todos os sites, inclusive os fora da minha lista';

async function openSettingsTab(page: Page): Promise<void> {
  await page.locator('[role="tab"][id$="-trigger-settings"]').click();
  await expect(page.getByRole('switch', { name: MONITOR_EVERYTHING })).toBeVisible();
}

// Radix focuses the first control of a dialog and Chromium paints a focus ring the prototype lacks.
async function screenshotWithoutFocus(page: Page, name: string, fullPage = false): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  // The tab scrolls inside the page, so a tall viewport is what shows the whole tab.
  if (fullPage) await page.setViewportSize({ width: 1280, height: TALL_VIEWPORT_HEIGHT });
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

// Changes the stored settings the way the options page reads them; restores them afterwards so
// the seed the later specs rely on is untouched.
async function withSettings(
  page: Page,
  changes: Record<string, unknown>,
  body: () => Promise<void>,
): Promise<void> {
  const original = await page.evaluate(
    async () => (await chrome.storage.local.get('settings')).settings,
  );
  await page.evaluate((merged) => chrome.storage.local.set({ settings: merged }), {
    ...original,
    ...changes,
  });
  try {
    await body();
  } finally {
    await page.evaluate((settings) => chrome.storage.local.set({ settings }), original);
  }
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`settings full page in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openSettingsTab(page);
    await screenshotWithoutFocus(page, `${colorScheme}-settings-full.png`, true);
  });

  test(`settings monitor everything off in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openSettingsTab(page);
    await withSettings(page, { monitoringMode: 'allowlist' }, async () => {
      await expect(page.getByRole('switch', { name: MONITOR_EVERYTHING })).not.toBeChecked();
      await screenshotWithoutFocus(page, `${colorScheme}-settings-monitor-off.png`, true);
    });
  });

  test(`settings turn on monitoring dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openSettingsTab(page);
    await withSettings(page, { monitoringMode: 'allowlist' }, async () => {
      await page.getByRole('switch', { name: MONITOR_EVERYTHING }).click();
      await expect(page.getByRole('dialog', { name: /Ativar o monitoramento/ })).toBeVisible();
      await screenshotWithoutFocus(page, `${colorScheme}-settings-turn-on-dialog.png`);
    });
  });

  test(`settings turn off monitoring dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openSettingsTab(page);
    await page.getByRole('switch', { name: MONITOR_EVERYTHING }).click();
    await expect(page.getByRole('dialog', { name: /Desligar o monitoramento/ })).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-settings-turn-off-dialog.png`);
  });

  test(`settings delete observed data dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openSettingsTab(page);
    await page.getByRole('button', { name: 'Apagar todos os dados observados' }).click();
    await expect(
      page.getByRole('dialog', { name: /Apagar todos os dados observados/ }),
    ).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-settings-delete-observed-dialog.png`);
  });

  test(`settings invalid idle threshold in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openSettingsTab(page);
    await page.getByRole('textbox', { name: 'Limite de inatividade (segundos)' }).fill('abc');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-settings-idle-error.png`, true);
  });
}
