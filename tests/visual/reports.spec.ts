import type { Page } from '@playwright/test';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

const TALL_VIEWPORT_HEIGHT = 1900;
const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];

async function openReports(
  openPage: (address: string, colorScheme: ColorScheme) => Promise<Page>,
  colorScheme: ColorScheme,
): Promise<Page> {
  const page = await openPage('options.html', colorScheme);
  await page.locator('[role="tab"][id$="-trigger-reports"]').click();
  await expect(page.getByRole('region', { name: 'Participação por site' })).toBeVisible();
  return page;
}

// Charts do not animate (reduced motion plus `isAnimationActive={false}`), but the screenshot still
// waits for the fonts and drops the focus ring the click left behind.
async function screenshotFullPage(page: Page, name: string): Promise<void> {
  // The Options page scrolls inside its own container, so a tall viewport shows the whole tab.
  await page.setViewportSize({ width: 1280, height: TALL_VIEWPORT_HEIGHT });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await settle(page);
  await expect(page).toHaveScreenshot(name);
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`reports full page in ${colorScheme}`, async ({ openPage }) => {
    const page = await openReports(openPage, colorScheme);
    await screenshotFullPage(page, `${colorScheme}-reports-full.png`);
  });

  test(`reports with a filter and a selected category in ${colorScheme}`, async ({ openPage }) => {
    const page = await openReports(openPage, colorScheme);
    await page.getByRole('button', { name: 'Sex' }).click();
    await page
      .getByRole('region', { name: 'Participação por categoria' })
      .getByRole('button')
      .first()
      .click();
    await screenshotFullPage(page, `${colorScheme}-reports-filtered.png`);
  });

  test(`reports empty range in ${colorScheme}`, async ({ openPage }) => {
    const page = await openReports(openPage, colorScheme);
    await page.getByRole('button', { name: 'Personalizado' }).click();
    await page.locator('#reports-first-day').fill('2020-01-01');
    await page.locator('#reports-last-day').fill('2020-01-02');
    await expect(page.getByText('Nada registrado')).toBeVisible();
    await screenshotFullPage(page, `${colorScheme}-reports-empty.png`);
  });

  test(`reports empty after filtering in ${colorScheme}`, async ({ openPage }) => {
    const page = await openReports(openPage, colorScheme);
    await page.getByLabel('Site', { exact: true }).selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Personalizado' }).click();
    await page.locator('#reports-first-day').fill('2020-01-01');
    await page.locator('#reports-last-day').fill('2020-01-02');
    await expect(page.getByText('Nenhum resultado para estes filtros')).toBeVisible();
    await screenshotFullPage(page, `${colorScheme}-reports-filtered-empty.png`);
  });
}
