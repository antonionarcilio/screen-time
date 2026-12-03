import type { Page } from '@playwright/test';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

// Runs inside the extension page, where the browser provides `chrome`; only what this spec uses.
declare const chrome: {
  storage: { local: { get(key: string): Promise<Record<string, unknown>> } };
};

const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];

async function openDataTab(page: Page): Promise<void> {
  await page.locator('[role="tab"][id$="-trigger-data"]').click();
  await expect(page.getByRole('button', { name: 'Exportar dados' })).toBeVisible();
}

// Radix focuses the first control of a dialog and Chromium paints a focus ring the prototype lacks.
async function screenshotWithoutFocus(page: Page, name: string): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

// A file that passes validation but writes nothing until the dialog is confirmed, which no spec does.
async function chooseBackupFile(page: Page, content: string): Promise<void> {
  const buffer = Buffer.from(content);
  await page
    .getByLabel('Arquivo de backup (JSON)')
    .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer });
}

async function validBackupText(page: Page): Promise<string> {
  const stored = await page.evaluate(() => chrome.storage.local.get('settings'));
  return JSON.stringify({
    formatVersion: 3,
    monitoringRules: [],
    categories: [],
    settings: stored.settings,
    limits: [],
    intervals: [],
    excludedHostnames: [],
    observed: [],
  });
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`data export dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDataTab(page);
    await page.getByRole('button', { name: 'Exportar dados' }).click();
    await expect(page.getByRole('dialog', { name: 'Exportar dados' })).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-data-export-dialog.png`);
  });

  test(`data import dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDataTab(page);
    await chooseBackupFile(page, await validBackupText(page));
    await expect(page.getByRole('dialog')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-data-import-dialog.png`);
  });

  test(`data import rejected file in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDataTab(page);
    await chooseBackupFile(page, '{ not json');
    await expect(page.getByRole('alert')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-data-import-rejected.png`);
  });

  test(`data delete all dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDataTab(page);
    await page.getByRole('button', { name: 'Apagar todos os intervalos' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-data-delete-all-dialog.png`);
  });

  test(`data delete older dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDataTab(page);
    await page.getByLabel('Apagar intervalos mais antigos que (dias)').fill('90');
    await page.getByRole('button', { name: 'Apagar intervalos antigos' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-data-delete-older-dialog.png`);
  });

  test(`data invalid days error in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openDataTab(page);
    await page.getByLabel('Apagar intervalos mais antigos que (dias)').fill('abc');
    await page.getByRole('button', { name: 'Apagar intervalos antigos' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-data-invalid-days.png`);
  });
}
