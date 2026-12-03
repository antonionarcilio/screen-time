import { expect, test } from './extension-fixtures';
import { settle } from './settle';

// The browser clips an extension popup at 600 px: past that the content scrolls.
const POPUP_MAXIMUM_HEIGHT_PIXELS = 600;

test('every popup state in the gallery is at most 600 px tall', async ({ openPage }) => {
  const page = await openPage('gallery.html', 'light');
  await settle(page);
  const heights = await page
    .locator('[data-popup-state]')
    .evaluateAll((frames) =>
      frames.map((frame) => [frame.getAttribute('data-popup-state'), frame.scrollHeight] as const),
    );
  expect(heights).toHaveLength(8);
  for (const [state, height] of heights) {
    expect(height, `popup state ${state}`).toBeLessThanOrEqual(POPUP_MAXIMUM_HEIGHT_PIXELS);
  }
});

test('the real popup document is at most 600 px tall', async ({ openPage }) => {
  const page = await openPage('popup.html', 'light');
  await expect(page.locator('#root')).not.toBeEmpty();
  await settle(page);
  const height = await page.evaluate(() => document.body.getBoundingClientRect().height);
  expect(height).toBeLessThanOrEqual(POPUP_MAXIMUM_HEIGHT_PIXELS);
});
