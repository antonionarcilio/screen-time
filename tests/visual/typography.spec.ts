import { INSTAGRAM_LIMIT_ID } from '../../src/entrypoints/gallery/seed/visual-ids';
import { expect, test } from './extension-fixtures';
import { settle } from './settle';

const BLOCK_ADDRESS = encodeURIComponent('https://instagram.com/');
const BRAND_FONT = 'Plus Jakarta Sans Variable';
const EXTENSION_PAGES = [
  'popup.html',
  'options.html',
  'gallery.html',
  `limit-blocked.html?limit=${INSTAGRAM_LIMIT_ID}&address=${BLOCK_ADDRESS}`,
];

// Chrome injects its own `body` font rule into every extension page; it must not win over ours.
for (const address of EXTENSION_PAGES) {
  test(`${address.split('?')[0]} renders in the brand font`, async ({ openPage }) => {
    const page = await openPage(address, 'light');
    // The popup draws its text only after reading the database; a font loads once text needs it.
    await expect(page.locator('#root')).not.toBeEmpty();
    await page.waitForFunction(() => document.body.innerText.trim().length > 0);
    await settle(page);
    const rendering = await page.evaluate((family) => {
      const declared = getComputedStyle(document.body).fontFamily;
      return { declared, loaded: document.fonts.check(`16px "${family}"`) };
    }, BRAND_FONT);
    expect(rendering.declared).toContain(BRAND_FONT);
    expect(rendering.loaded).toBe(true);
  });
}
