import { expect, test, type ColorScheme } from './extension-fixtures';
import { settle } from './settle';

const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark'];

for (const colorScheme of COLOR_SCHEMES) {
  test(`gallery sections in ${colorScheme}`, async ({ openPage }) => {
    const page = await openPage('gallery.html', colorScheme);
    await settle(page);
    const sections = page.locator('[data-gallery-section]');
    const identifiers = await sections.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-gallery-section') ?? ''),
    );
    expect(identifiers.length).toBeGreaterThan(10);
    for (const identifier of identifiers) {
      const section = page.locator(`[data-gallery-section="${identifier}"]`);
      await expect(section).toHaveScreenshot(`${colorScheme}-${identifier}.png`);
    }
  });
}
