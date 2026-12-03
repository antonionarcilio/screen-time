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

async function openCategoriesTab(page: Page): Promise<void> {
  await page.locator('[role="tab"][id$="-trigger-categories"]').click();
  await expect(page.locator('[role="tabpanel"]:visible')).toBeVisible();
}

// Radix focuses the first field of a dialog and Chromium paints a focus ring the prototype lacks.
async function screenshotWithoutFocus(page: Page, name: string): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

// Writes the stored categories the way the options page reads them; restores them afterwards so
// the seed the later specs rely on is untouched.
async function withoutCategories(page: Page, body: () => Promise<void>): Promise<void> {
  const original = await page.evaluate(
    async () => (await chrome.storage.local.get('categories')).categories,
  );
  await page.evaluate(() => chrome.storage.local.set({ categories: [] }));
  try {
    await body();
  } finally {
    await page.evaluate((categories) => chrome.storage.local.set({ categories }), original);
  }
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`categories empty state in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openCategoriesTab(page);
    await withoutCategories(page, async () => {
      await expect(page.getByRole('button', { name: 'Criar categoria' })).toBeVisible();
      await screenshotWithoutFocus(page, `${colorScheme}-categories-empty.png`);
    });
  });

  test(`new category dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openCategoriesTab(page);
    await withoutCategories(page, async () => {
      await page.getByRole('button', { name: 'Criar categoria' }).click();
      await expect(page.getByRole('dialog', { name: 'Nova categoria' })).toBeVisible();
      await screenshotWithoutFocus(page, `${colorScheme}-categories-new-dialog.png`);
    });
  });

  test(`edit category dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openCategoriesTab(page);
    await page.getByRole('button', { name: 'Editar categoria Trabalho' }).click();
    await expect(page.getByRole('dialog', { name: 'Editar categoria' })).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-categories-edit-dialog.png`);
  });

  test(`delete category dialog in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('options.html', colorScheme);
    await openCategoriesTab(page);
    await page.getByRole('button', { name: 'Remover categoria Trabalho' }).click();
    await expect(page.getByRole('dialog', { name: 'Excluir categoria Trabalho?' })).toBeVisible();
    await screenshotWithoutFocus(page, `${colorScheme}-categories-delete-dialog.png`);
  });
}
