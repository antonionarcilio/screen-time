import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

// WxtVitest swaps `wxt/browser` for the fake browser, so platform adapters run unchanged in tests.
export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    environment: 'jsdom',
    globals: true,
    // The design-token test reads globals.css as text; the default stubs every stylesheet to empty.
    css: { include: [/globals\.css/] },
    setupFiles: ['src/testing/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
