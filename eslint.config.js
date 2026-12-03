import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '.output/',
      'playwright-report/',
      'test-results/',
      '.vitest/',
      '.wxt/',
      'node_modules/',
      'coverage/',
      'src/ui/components/ui/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat['recommended-latest'],
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      'max-lines': ['error', { max: 500, skipBlankLines: false }],
      'max-lines-per-function': ['error', { max: 20, skipBlankLines: true, skipComments: true }],
      'max-depth': ['error', 2],
    },
  },
  // Gallery sections are long runs of demo JSX; visual specs and fixtures follow test conventions.
  {
    files: ['**/*.test.{ts,tsx}', 'tests/visual/**/*.ts', 'src/entrypoints/gallery/**/*.tsx'],
    rules: { 'max-lines-per-function': 'off' },
  },
);
