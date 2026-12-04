import { defineConfig } from '@playwright/test';

// One worker: the specs share one Chromium profile that holds the loaded extension and its seed.
export default defineConfig({
  testDir: 'tests/visual',
  outputDir: 'test-results',
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFileName}/{arg}{ext}',
  workers: 1,
  fullyParallel: false,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  // 20 pixels absolute, not a ratio: a ratio of 0.2 % (about 2000 pixels of a page) hid a shrunken
  // search box and stale baselines. The AI card varies by up to 4 pixels between runs.
  expect: { toHaveScreenshot: { maxDiffPixels: 20, animations: 'disabled' } },
});
