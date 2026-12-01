import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// Permissions are fixed by the product rules (AGENTS.md): adding one needs approval.
// No host_permissions and no content scripts, so the extension can be trusted on the stores.
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    default_locale: 'en',
    name: '__MSG_extensionName__',
    description: '__MSG_extensionDescription__',
    permissions: ['storage', 'idle', 'alarms', 'tabs', 'unlimitedStorage'],
  },
});
