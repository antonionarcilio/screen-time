import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// The component gallery and its seeding exist only for the visual tests (`wxt build --mode visual`).
// Every other mode drops the entrypoint by name before WXT builds anything (docs: hooks,
// `entrypoints:found`), so the shipped extension carries no gallery file, manifest line or seed.
const VISUAL_MODE = 'visual';
const GALLERY_ENTRYPOINT_NAME = 'gallery';

// Permissions are fixed by the product rules (AGENTS.md): adding one needs approval.
// No host_permissions and no content scripts, so the extension can be trusted on the stores.
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  hooks: {
    // The visual build lands in .output/chrome-mv3-visual (WXT's {{modeSuffix}}), so it never
    // overwrites the production build in .output/chrome-mv3.
    'entrypoints:found': (wxt, entrypointInfos) => {
      if (wxt.config.mode === VISUAL_MODE) return;
      const galleryIndex = entrypointInfos.findIndex(
        (info) => info.name === GALLERY_ENTRYPOINT_NAME,
      );
      if (galleryIndex !== -1) entrypointInfos.splice(galleryIndex, 1);
    },
  },
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    default_locale: 'en',
    name: '__MSG_extensionName__',
    description: '__MSG_extensionDescription__',
    permissions: ['storage', 'idle', 'alarms', 'tabs', 'unlimitedStorage'],
  },
});
