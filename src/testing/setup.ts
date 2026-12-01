import '@testing-library/jest-dom/vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Reset between tests so listeners and storage never leak from one test to the next.
afterEach(() => {
  cleanup();
  fakeBrowser.reset();
});
