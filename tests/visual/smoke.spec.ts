import { INSTAGRAM_LIMIT_ID } from '../../src/entrypoints/gallery/seed/visual-ids';
import { expect, test } from './extension-fixtures';
import { settle } from './settle';

const BLOCK_ADDRESS = encodeURIComponent('https://instagram.com/');
const PAGES_WITHOUT_BASELINE = [
  { name: 'popup', address: 'popup.html' },
  {
    name: 'limit-blocked',
    address: `limit-blocked.html?limit=${INSTAGRAM_LIMIT_ID}&address=${BLOCK_ADDRESS}`,
  },
];

for (const { name, address } of PAGES_WITHOUT_BASELINE) {
  test(`${name} opens without console errors`, async ({ openPage, pageErrors }) => {
    const page = await openPage(address, 'light');
    await settle(page);
    await expect(page.locator('#root')).not.toBeEmpty();
    expect(pageErrors).toEqual([]);
  });
}
