import type { Page } from '@playwright/test';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

const TALL_VIEWPORT_HEIGHT = 3500;
const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];

async function openReports(
  openPage: (address: string, colorScheme: ColorScheme) => Promise<Page>,
  colorScheme: ColorScheme,
): Promise<Page> {
  const page = await openPage('options.html', colorScheme);
  await page.locator('[role="tab"][id$="-trigger-reports"]').click();
  await expect(page.getByRole('region', { name: 'Participação', exact: true })).toBeVisible();
  // The heatmap and the insight cards load on their own queries; waiting keeps the page height steady.
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(page.getByText('Tempo total hoje')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Aderência aos limites' })).toBeVisible();
  return page;
}

// Charts do not animate (reduced motion plus `isAnimationActive={false}`), but the screenshot still
// waits for the fonts and drops the focus ring the click left behind.
async function screenshotFullPage(page: Page, name: string): Promise<void> {
  // The Options page scrolls inside its own container, so a tall viewport shows the whole tab.
  await page.setViewportSize({ width: 1280, height: TALL_VIEWPORT_HEIGHT });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  // Clicking a control scrolls the page and leaves the pointer over a heatmap cell (its readout).
  await page.mouse.move(0, 0);
  await page.evaluate(() =>
    document.querySelectorAll('*').forEach((element) => element.scrollTo?.(0, 0)),
  );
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
    // By name, never `.first()`: the order of the list follows the arrival of the data, and under load
    // a different first category was selected, which made this baseline fail now and then.
    await page
      .getByRole('region', { name: 'Categorias', exact: true })
      .getByRole('button', { name: /Redes sociais/ })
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

  test(`reports AI card with data in ${colorScheme}`, async ({ openPage }) => {
    const page = await openReports(openPage, colorScheme);
    const card = page.getByRole('region', { name: 'Análise com IA' });
    await expect(card.getByTestId('ai-prompt-preview')).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await settle(page);
    await expect(card).toHaveScreenshot(`${colorScheme}-reports-ai-card.png`);
  });

  test(`reports AI card without data in ${colorScheme}`, async ({ openPage }) => {
    const page = await openReports(openPage, colorScheme);
    await page.getByRole('button', { name: 'Personalizado' }).click();
    await page.locator('#reports-first-day').fill('2020-01-01');
    await page.locator('#reports-last-day').fill('2020-01-02');
    const card = page.getByRole('region', { name: 'Análise com IA' });
    await expect(card.getByText('Sem dados para analisar')).toBeVisible();
    await expect(card.getByRole('button', { name: 'Copiar prompt' })).toBeDisabled();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await settle(page);
    await expect(card).toHaveScreenshot(`${colorScheme}-reports-ai-card-no-data.png`);
  });
}

test('copying the prompt confirms with a toast and makes no network request', async ({
  openPage,
  extensionContext,
}) => {
  const requests: string[] = [];
  extensionContext.on('request', (request) => requests.push(request.url()));
  const page = await openReports(openPage, 'light');
  await expect(page.getByTestId('ai-prompt-preview')).toBeVisible();
  requests.length = 0;
  await page.getByRole('button', { name: 'Copiar prompt' }).click();
  await expect(page.getByText('Prompt copiado para a área de transferência')).toBeVisible();
  expect(requests.filter((address) => !address.startsWith('chrome-extension://'))).toEqual([]);
});
