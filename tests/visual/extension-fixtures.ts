import { chromium, test as base, type BrowserContext, type Page } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  FIXED_NOW_ISO,
  VISUAL_LOCALE,
  VISUAL_TIME_ZONE,
} from '../../src/entrypoints/gallery/seed/fixed-now';

const EXTENSION_FOLDER = resolve('.output/chrome-mv3-visual');
const SEED_MARKER_SELECTOR = 'html[data-visual-seed]';

export type ColorScheme = 'light' | 'dark';

interface ExtensionFixtures {
  extensionId: string;
  /** Console errors and uncaught exceptions of every page `openPage` opened in this test. */
  pageErrors: string[];
  /** Opens an extension page in `colorScheme` with every source of variation pinned. */
  openPage: (address: string, colorScheme: ColorScheme) => Promise<Page>;
}

interface WorkerFixtures {
  extensionContext: BrowserContext;
}

// "chromium" channel = the full Chromium in its new headless mode, the only one that loads extensions.
async function launchWithExtension(profileFolder: string): Promise<BrowserContext> {
  return chromium.launchPersistentContext(profileFolder, {
    channel: 'chromium',
    headless: true,
    locale: VISUAL_LOCALE,
    timezoneId: VISUAL_TIME_ZONE,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    args: [
      `--disable-extensions-except=${EXTENSION_FOLDER}`,
      `--load-extension=${EXTENSION_FOLDER}`,
      `--lang=${VISUAL_LOCALE}`,
    ],
  });
}

async function readExtensionId(context: BrowserContext): Promise<string> {
  const [worker = await context.waitForEvent('serviceworker')] = context.serviceWorkers();
  return new URL(worker.url()).host;
}

// The gallery page is the only code that seeds: opening it with `?seed` imports the backup once.
async function seedThroughGallery(context: BrowserContext, extensionId: string): Promise<void> {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/gallery.html?seed`);
  await page.waitForSelector(SEED_MARKER_SELECTOR, { state: 'attached' });
  await page.close();
}

function recordPageErrors(page: Page, errors: string[]): void {
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });
}

export const test = base.extend<ExtensionFixtures, WorkerFixtures>({
  extensionContext: [
    // Playwright requires the destructured fixtures argument even when it is empty.
    // eslint-disable-next-line no-empty-pattern
    async ({}, provide) => {
      const profileFolder = mkdtempSync(join(tmpdir(), 'screen-time-visual-'));
      const context = await launchWithExtension(profileFolder);
      await context.clock.setFixedTime(FIXED_NOW_ISO);
      await seedThroughGallery(context, await readExtensionId(context));
      await provide(context);
      await context.close();
      rmSync(profileFolder, { recursive: true, force: true });
    },
    { scope: 'worker' },
  ],
  extensionId: async ({ extensionContext }, provide) =>
    provide(await readExtensionId(extensionContext)),
  pageErrors: async ({}, provide) => provide([]), // eslint-disable-line no-empty-pattern
  openPage: async ({ extensionContext, extensionId, pageErrors }, provide) => {
    await provide(async (address, colorScheme) => {
      const page = await extensionContext.newPage();
      recordPageErrors(page, pageErrors);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(`chrome-extension://${extensionId}/${address}`);
      return page;
    });
  },
});

export const expect = test.expect;
