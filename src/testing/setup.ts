import '@testing-library/jest-dom/vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { applyLanguageOverride } from '@/platform/translate';
import { stubMatchMedia } from './stub-match-media';

// The sidebar's mobile check needs matchMedia in every test that mounts the options page.
stubMatchMedia();

// Reset between tests so listeners and storage never leak from one test to the next.
afterEach(() => {
  cleanup();
  fakeBrowser.reset();
  applyLanguageOverride('browser');
  document.documentElement.classList.remove('dark');
});
