import {
  INSTAGRAM_LIMIT_ID,
  YOUTUBE_LIMIT_ID,
} from '../../src/entrypoints/gallery/seed/visual-ids';
import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];
// The seed has an Instagram soft limit and a YouTube hard limit.
const BLOCKED_STATES = [
  { mode: 'soft', limitId: INSTAGRAM_LIMIT_ID, address: 'https://instagram.com/' },
  { mode: 'hard', limitId: YOUTUBE_LIMIT_ID, address: 'https://youtube.com/' },
];

for (const colorScheme of COLOR_SCHEMES) {
  for (const { mode, limitId, address } of BLOCKED_STATES) {
    test(`limit block page of a ${mode} limit in ${colorScheme}`, async ({ openPage }) => {
      const query = `limit=${limitId}&address=${encodeURIComponent(address)}`;
      const page = await openPage(`limit-blocked.html?${query}`, colorScheme);
      await expect(page.getByRole('progressbar')).toBeVisible();
      await settle(page);
      await expect(page).toHaveScreenshot(`${colorScheme}-${mode}.png`);
    });
  }
}
