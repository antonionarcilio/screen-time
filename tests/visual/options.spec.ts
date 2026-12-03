import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];
const OPTIONS_TABS = [
  'reports',
  'monitored-sites',
  'categories',
  'limits',
  'discover',
  'settings',
  'data',
];

for (const colorScheme of COLOR_SCHEMES) {
  for (const tabValue of OPTIONS_TABS) {
    test(`options tab ${tabValue} in ${colorScheme}`, async ({ openPage }) => {
      const page = await openPage('options.html', colorScheme);
      await page.locator(`[role="tab"][id$="-trigger-${tabValue}"]`).click();
      await expect(page.locator('[role="tabpanel"]:visible')).toBeVisible();
      // Radix focuses the clicked tab and Chromium then paints a focus ring the prototype lacks.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await settle(page);
      await expect(page).toHaveScreenshot(`${colorScheme}-${tabValue}.png`);
    });
  }
}
